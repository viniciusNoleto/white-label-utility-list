import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { users } from '@/db/schema';
import { verifyPassword, verifyPasswordAgainstDummy } from '@/libs/auth/password';
import { createSession } from '@/libs/auth/refreshToken';
import { setAuthCookies } from '@/libs/auth/cookies';
import { jsonOk, jsonError, jsonTooManyRequests, msg, MESSAGES } from '@/libs/api';
import { consumeRateLimit, getClientIp, resetRateLimit, UNKNOWN_IP } from '@/libs/rate-limit';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

const INVALID_CREDENTIALS = msg(
  'E-mail ou senha inválidos.',
  'Correo o contraseña inválidos.',
  'Invalid email or password.',
);

const PENDING_APPROVAL = msg(
  'Sua conta ainda não foi aprovada por um administrador.',
  'Tu cuenta aún no ha sido aprobada por un administrador.',
  'Your account has not been approved by an administrator yet.',
);

const ACCOUNT_REJECTED = msg(
  'Seu cadastro foi recusado por um administrador. Entre em contato com o responsável pelo sistema.',
  'Tu registro fue rechazado por un administrador. Ponte en contacto con el responsable del sistema.',
  'Your registration was rejected by an administrator. Please contact the system owner.',
);

// Por IP+e-mail: freia força bruta numa conta. Por IP: freia varredura de muitas contas a partir da mesma origem.
const LOGIN_LIMIT_PER_ACCOUNT = { limit: 10, windowMs: 15 * 60 * 1000 };
const LOGIN_LIMIT_PER_IP = { limit: 50, windowMs: 15 * 60 * 1000 };

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !password) return jsonError(MESSAGES.invalidPayload, 422);

    const ip = getClientIp(request);
    const accountKey = `login:${ip}:${email}`;

    // O limite por IP só vale quando o IP é conhecido (atrás do nginx, via X-Real-IP).
    // Sem proxy (dev, testes) todo mundo cairia na mesma chave "unknown" e um usuário
    // bloquearia os outros; o limite por conta continua valendo sempre.
    const rules = ip === UNKNOWN_IP
      ? [[accountKey, LOGIN_LIMIT_PER_ACCOUNT]] as const
      : [[accountKey, LOGIN_LIMIT_PER_ACCOUNT], [`login:${ip}`, LOGIN_LIMIT_PER_IP]] as const;

    for (const [key, rule] of rules) {
      const result = consumeRateLimit(key, rule.limit, rule.windowMs);
      if (!result.allowed) return jsonTooManyRequests(result.retryAfterSeconds);
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    const passwordMatches = user
      ? await verifyPassword(password, user.password_hash)
      : await verifyPasswordAgainstDummy(password);

    if (!user || !passwordMatches) return jsonError(INVALID_CREDENTIALS, 401);

    // Status só é revelado para quem acertou a senha.
    if (user.status === EUserStatus.REJECTED) return jsonError(ACCOUNT_REJECTED, 403);
    if (user.status !== EUserStatus.APPROVED) return jsonError(PENDING_APPROVAL, 403);

    resetRateLimit(accountKey);

    const session = await createSession(user.id);

    // Os tokens NÃO vão no corpo: só em cookies httpOnly (ver libs/auth/cookies.ts).
    const response: NextResponse = jsonOk(
      { user: { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status } },
      msg('Login realizado com sucesso.', 'Inicio de sesión exitoso.', 'Logged in successfully.'),
    );

    setAuthCookies(request, response, session);

    return response;
  } catch (error) {
    console.error('[auth/login]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
