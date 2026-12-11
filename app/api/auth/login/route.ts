import 'server-only';

import { verifyPassword, verifyPasswordAgainstDummy } from '@/libs/auth/password';
import { setAuthCookies } from '@/libs/auth/cookies';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { clientIp, isRateLimited, rateLimitResponse, resetRateLimit } from '@/libs/rateLimiter';
import { createSessionRepository } from '@/src/resources/auth/repositories/createSession';
import { getUserByEmailRepository } from '@/src/resources/user/repositories/getUserByEmail';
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

const LOGIN_LIMIT_PER_ACCOUNT = { scope: 'POST /api/auth/login:account', limit: 10, duration: 15 * 60 };
const LOGIN_LIMIT_PER_IP = { scope: 'POST /api/auth/login', limit: 50, duration: 15 * 60 };

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !password) return jsonError(MESSAGES.invalidPayload, 422);

    const accountLimit = { ...LOGIN_LIMIT_PER_ACCOUNT, identifier: `${clientIp(request) ?? 'unknown'}:${email}` };

    const retryAfter = await isRateLimited(request, accountLimit) ?? await isRateLimited(request, LOGIN_LIMIT_PER_IP);
    if (retryAfter) return rateLimitResponse(retryAfter);

    const user = await getUserByEmailRepository(email);

    const passwordMatches = user
      ? await verifyPassword(password, user.password_hash)
      : await verifyPasswordAgainstDummy(password);

    if (!user || !passwordMatches) return jsonError(INVALID_CREDENTIALS, 401);

    // Status só é revelado para quem acertou a senha.
    if (user.status !== EUserStatus.APPROVED) return jsonError(PENDING_APPROVAL, 403);

    await resetRateLimit(request, accountLimit);

    const session = await createSessionRepository(user.id);

    const response = jsonOk(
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
