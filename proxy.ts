import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '@/libs/auth/tokens';
import { validateAccessToken } from '@/libs/auth/accessToken';
import { rotateSession } from '@/libs/auth/refreshToken';
import { clearAuthCookies, setAuthCookies } from '@/libs/auth/cookies';

/**
 * Renova a sessão em navegações de página quando o access token expirou.
 *
 * As rotas `/api` não passam por aqui: o client chama `/api/auth/token/refresh`
 * ao receber 401 (ver utils/appClient.ts). Os dois caminhos usam o mesmo cookie
 * httpOnly e o mesmo `rotateSession` atômico — o browser é a única fonte da verdade.
 */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next')
    || pathname.startsWith('/api')
    || pathname.startsWith('/favicon')
    || pathname.startsWith('/site.webmanifest')
    || pathname.startsWith('/apple-touch-icon')
    || pathname.startsWith('/android-chrome')
  ) {
    return NextResponse.next();
  }

  const accessTokenCookie = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
  const refreshTokenCookie = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value ?? null;

  const hasValidAccessToken = !!(await validateAccessToken(accessTokenCookie));

  if (hasValidAccessToken || !refreshTokenCookie) return NextResponse.next();

  const rotated = await rotateSession(refreshTokenCookie);

  if (!rotated.ok) {
    // Outra requisição (outra aba, ou uma chamada de API) acabou de rotacionar este
    // token. O browser já tem — ou está recebendo — o par novo; repetir a navegação
    // faz a requisição sair com ele. Não limpamos os cookies para não derrubar a sessão.
    if (rotated.reason === 'concurrent' && (request.method === 'GET' || request.method === 'HEAD')) {
      return NextResponse.redirect(request.nextUrl);
    }

    if (pathname.startsWith('/auth/')) return NextResponse.next();

    const response = NextResponse.redirect(new URL('/auth/login', request.nextUrl));
    clearAuthCookies(request, response);
    return response;
  }

  // O Set-Cookie só vale para as PRÓXIMAS requisições do browser. A requisição atual
  // segue para o layout com o cookie antigo (já expirado) — o `verifySession` veria um
  // access inválido e mandaria para o login. Por isso os cookies novos também são
  // repassados no header da requisição que continua.
  request.cookies.set(ACCESS_TOKEN_COOKIE, rotated.accessToken);
  request.cookies.set(REFRESH_TOKEN_COOKIE, rotated.refreshToken);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('cookie', request.cookies.toString());

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  setAuthCookies(request, response, rotated);

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:png|svg|ico|webmanifest)$).*)'],
};
