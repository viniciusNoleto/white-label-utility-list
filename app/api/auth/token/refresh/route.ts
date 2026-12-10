import { NextResponse } from 'next/server';
import { getApprovedUser } from '@/libs/auth/dal';
import { rotateSession } from '@/libs/auth/refreshToken';
import { clearAuthCookies, getRequestCookie, setAuthCookies } from '@/libs/auth/cookies';
import { REFRESH_TOKEN_COOKIE } from '@/libs/auth/tokens';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';

const CONCURRENT_REFRESH = msg(
  'A sessão acabou de ser renovada por outra requisição. Tente novamente.',
  'La sesión acaba de ser renovada por otra solicitud. Inténtalo de nuevo.',
  'The session was just renewed by another request. Please retry.',
);

/**
 * Rotaciona o par de tokens a partir do refresh token do cookie httpOnly.
 *
 * - 200: cookies novos gravados, devolve o usuário atualizado.
 * - 409: outra requisição rotacionou este mesmo token há instantes (abas/requisições
 *   concorrentes). Os cookies NÃO são limpos — o browser já recebeu (ou está
 *   recebendo) o par novo pela outra resposta; o client só precisa repetir a chamada.
 * - 401: sessão inválida/expirada/reusada — cookies limpos.
 */
export async function POST(request: Request) {
  try {
    const refreshToken = getRequestCookie(request, REFRESH_TOKEN_COOKIE);

    const unauthorized = () => {
      const response = jsonError(MESSAGES.unauthorized, 401);
      clearAuthCookies(request, response);
      return response;
    };

    if (!refreshToken) return unauthorized();

    const rotated = await rotateSession(refreshToken);

    if (!rotated.ok) {
      if (rotated.reason === 'concurrent') return jsonError(CONCURRENT_REFRESH, 409);
      return unauthorized();
    }

    const user = await getApprovedUser(rotated.userId);
    if (!user) return unauthorized();

    const response: NextResponse = jsonOk({ user }, MESSAGES.operationOk);
    setAuthCookies(request, response, rotated);

    return response;
  } catch (error) {
    console.error('[auth/token/refresh]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
