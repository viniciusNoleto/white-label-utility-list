import { eq } from 'drizzle-orm';
import { db, isUniqueViolation } from '@/libs/db';
import { users } from '@/db/schema';
import { hashPassword } from '@/libs/auth/password';
import { jsonOk, jsonError, jsonTooManyRequests, msg, MESSAGES } from '@/libs/api';
import { consumeRateLimit, getClientIp, UNKNOWN_IP } from '@/libs/rate-limit';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

const EMAIL_TAKEN = msg('Este e-mail já está cadastrado.', 'Este correo ya está registrado.', 'This email is already registered.');

const PRIVACY_REQUIRED = msg(
  'É preciso aceitar o aviso de privacidade para criar a conta.',
  'Debes aceptar el aviso de privacidad para crear la cuenta.',
  'You must accept the privacy notice to create an account.',
);

const REGISTER_LIMIT_PER_IP = { limit: 10, windowMs: 60 * 60 * 1000 };

// Validação mínima de formato; a confirmação real do e-mail ficaria a cargo de um fluxo de verificação.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    // Só com IP conhecido (atrás do nginx) — ver comentário equivalente no login.
    const ip = getClientIp(request);

    if (ip !== UNKNOWN_IP) {
      const rate = consumeRateLimit(`register:${ip}`, REGISTER_LIMIT_PER_IP.limit, REGISTER_LIMIT_PER_IP.windowMs);
      if (!rate.allowed) return jsonTooManyRequests(rate.retryAfterSeconds);
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!name || name.length > 150 || !EMAIL_PATTERN.test(email) || email.length > 255 || password.length < 8 || password.length > 128) {
      return jsonError(MESSAGES.invalidPayload, 422);
    }

    if (body?.privacy_accepted !== true) return jsonError(PRIVACY_REQUIRED, 422);

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) return jsonError(EMAIL_TAKEN, 409);

    try {
      await db.insert(users).values({
        name,
        email,
        password_hash: await hashPassword(password),
        role: EUserRole.USER,
        status: EUserStatus.PENDING,
        privacy_accepted_at: new Date(),
      });
    } catch (error) {
      // Dois cadastros simultâneos com o mesmo e-mail: o SELECT acima deixa os dois passarem,
      // mas a constraint UNIQUE barra o segundo. Responde 409, não 500.
      if (isUniqueViolation(error)) return jsonError(EMAIL_TAKEN, 409);
      throw error;
    }

    return jsonOk(
      null,
      msg(
        'Cadastro realizado! Sua conta está aguardando aprovação de um administrador.',
        '¡Registro realizado! Tu cuenta está esperando la aprobación de un administrador.',
        'Registration complete! Your account is awaiting administrator approval.',
      ),
      201,
    );
  } catch (error) {
    console.error('[auth/register]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
