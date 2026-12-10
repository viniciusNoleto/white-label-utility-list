import { validateAccessToken } from '@/libs/auth/accessToken';
import { revokeSessionByAccessTokenId, revokeRefreshToken } from '@/libs/auth/refreshToken';
import { clearAuthCookies, getRequestCookie } from '@/libs/auth/cookies';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '@/libs/auth/tokens';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';

export async function POST(request: Request) {
  try {
    const valid = await validateAccessToken(getRequestCookie(request, ACCESS_TOKEN_COOKIE));
    if (valid) await revokeSessionByAccessTokenId(valid.id);

    // O access pode já ter expirado; o refresh do cookie é revogado de qualquer forma.
    const refreshToken = getRequestCookie(request, REFRESH_TOKEN_COOKIE);
    if (refreshToken) await revokeRefreshToken(refreshToken);

    const response = jsonOk(null, msg('Sessão encerrada.', 'Sesión cerrada.', 'Signed out.'));
    clearAuthCookies(request, response);

    return response;
  } catch (error) {
    console.error('[auth/logout]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
