import type { NextResponse } from 'next/server';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, ACCESS_TOKEN_TTL_MS, REFRESH_TOKEN_TTL_MS } from './tokens';

/**
 * Os tokens vivem SOMENTE em cookies `httpOnly`, escritos pelo servidor.
 *
 * Antes, o client lia e escrevia os mesmos cookies via `document.cookie` (e
 * mandava `Authorization: Bearer`), enquanto o `proxy.ts` também os rotacionava
 * via `Set-Cookie`. Eram dois donos do mesmo par de tokens — o store do client
 * podia ficar com um refresh já trocado pelo proxy — e o refresh de 30 dias
 * ficava acessível a qualquer XSS. Agora o browser é o único lugar onde o par
 * existe, o JS da página não enxerga os valores, e todos os pontos que rotacionam
 * (proxy, rota de refresh, login) passam por estas funções.
 *
 * `SameSite=Strict` impede que o browser envie os cookies em requisições
 * originadas de outro site — é o que protege as rotas de API contra CSRF agora
 * que a autenticação delas é feita pelo cookie.
 */
function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers.get('x-forwarded-proto');
  if (forwardedProto) return forwardedProto.split(',')[0].trim() === 'https';
  return new URL(request.url).protocol === 'https:';
}

function baseCookieOptions(request: Request) {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'strict' as const,
    // Por requisição, e não por NODE_ENV: homolog pode rodar em HTTP puro (APP_PORT
    // sem certificado) e um cookie `secure` nunca seria gravado pelo browser.
    secure: isSecureRequest(request),
  };
}

export function setAuthCookies(request: Request, response: NextResponse, tokens: { accessToken: string; refreshToken: string }) {
  const options = baseCookieOptions(request);

  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, { ...options, maxAge: ACCESS_TOKEN_TTL_MS / 1000 });
  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, { ...options, maxAge: REFRESH_TOKEN_TTL_MS / 1000 });
}

export function clearAuthCookies(request: Request, response: NextResponse) {
  const options = baseCookieOptions(request);

  response.cookies.set(ACCESS_TOKEN_COOKIE, '', { ...options, maxAge: 0 });
  response.cookies.set(REFRESH_TOKEN_COOKIE, '', { ...options, maxAge: 0 });
}

/** Lê um cookie direto do header da requisição (funciona com `Request` puro, sem depender de `next/headers`). */
export function getRequestCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;

  for (const part of header.split(';')) {
    const separatorIndex = part.indexOf('=');
    if (separatorIndex === -1) continue;

    if (part.slice(0, separatorIndex).trim() === name) {
      const value = part.slice(separatorIndex + 1).trim();

      try {
        return decodeURIComponent(value) || null;
      } catch {
        return value || null;
      }
    }
  }

  return null;
}
