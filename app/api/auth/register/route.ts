import 'server-only';

import { hashPassword } from '@/libs/auth/password';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { createUserRepository } from '@/src/resources/user/repositories/createUser';

const EMAIL_TAKEN = msg('Este e-mail já está cadastrado.', 'Este correo ya está registrado.', 'This email is already registered.');

const PRIVACY_REQUIRED = msg(
  'É preciso aceitar o aviso de privacidade para criar a conta.',
  'Debes aceptar el aviso de privacidad para crear la cuenta.',
  'You must accept the privacy notice to create an account.',
);

const REGISTER_LIMIT_PER_IP = { scope: 'POST /api/auth/register', limit: 10, duration: 60 * 60 };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const retryAfter = await isRateLimited(request, REGISTER_LIMIT_PER_IP);
    if (retryAfter) return rateLimitResponse(retryAfter);

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!name || name.length > 150 || !EMAIL_PATTERN.test(email) || email.length > 255 || password.length < 8 || password.length > 128) {
      return jsonError(MESSAGES.invalidPayload, 422);
    }

    if (body?.privacy_accepted !== true) return jsonError(PRIVACY_REQUIRED, 422);

    const created = await createUserRepository({ name, email, passwordHash: await hashPassword(password) });
    if (!created) return jsonError(EMAIL_TAKEN, 409);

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
