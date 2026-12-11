import 'server-only';

import { NextResponse } from 'next/server';
import { clearAuthCookies, getRequestCookie, setAuthCookies } from '@/libs/auth/cookies';
import { refreshSessionOnce } from '@/libs/auth/session';
import { REFRESH_TOKEN_COOKIE } from '@/libs/auth/tokens';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { getUserByIdRepository } from '@/src/resources/user/repositories/getUserById';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

const CONCURRENT_REFRESH = msg(
  'A sessão acabou de ser renovada por outra requisição. Tente novamente.',
  'La sesión acaba de ser renovada por otra solicitud. Inténtalo de nuevo.',
  'The session was just renewed by another request. Please retry.',
);

// 409: outra réplica rotacionou este token há instantes. Os cookies não são limpos: o browser recebe o
// par novo pela outra resposta e o client só repete a chamada.
export async function POST(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'POST /api/auth/token/refresh' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const unauthorized = () => {
    const response = jsonError(MESSAGES.unauthorized, 401);
    clearAuthCookies(request, response);
    return response;
  };

  try {
    const refreshToken = getRequestCookie(request, REFRESH_TOKEN_COOKIE);
    if (!refreshToken) return unauthorized();

    const rotated = await refreshSessionOnce(refreshToken);

    if (!rotated.ok) {
      if (rotated.reason === 'concurrent') return jsonError(CONCURRENT_REFRESH, 409);
      return unauthorized();
    }

    const user = await getUserByIdRepository(rotated.userId);
    if (!user || user.status !== EUserStatus.APPROVED) return unauthorized();

    const response: NextResponse = jsonOk({ user: { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status } }, MESSAGES.operationOk);
    setAuthCookies(request, response, rotated);

    return response;
  } catch (error) {
    console.error('[auth/token/refresh]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
