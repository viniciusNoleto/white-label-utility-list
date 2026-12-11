import 'server-only';

import { clearAuthCookies, getRequestCookie } from '@/libs/auth/cookies';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '@/libs/auth/tokens';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { getValidAccessTokenRepository } from '@/src/resources/auth/repositories/getValidAccessToken';
import { revokeSessionRepository } from '@/src/resources/auth/repositories/revokeSession';

// Sem requireApiUser: com o access já vencido ainda precisa revogar o refresh e apagar os cookies.
export async function POST(request: Request) {
  try {
    const accessToken = await getValidAccessTokenRepository(getRequestCookie(request, ACCESS_TOKEN_COOKIE));

    await revokeSessionRepository({
      accessTokenId: accessToken?.id ?? null,
      refreshToken: getRequestCookie(request, REFRESH_TOKEN_COOKIE),
    });

    const response = jsonOk(null, msg('Sessão encerrada.', 'Sesión cerrada.', 'Signed out.'));
    clearAuthCookies(request, response);

    return response;
  } catch (error) {
    console.error('[auth/logout]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
