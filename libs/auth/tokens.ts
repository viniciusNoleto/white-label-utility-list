import 'server-only';

import { randomBytes, createHash } from 'crypto';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

export const ACCESS_TOKEN_TTL_MS = 1000 * 60 * 2;
export const REFRESH_TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30;

// O cookie morre 15 s antes do token: "cookie presente" implica "token válido", e o `proxy.ts`
// decide renovar só pela ausência do cookie, sem consultar o banco a cada navegação.
export const ACCESS_TOKEN_COOKIE_MAX_AGE_S = (ACCESS_TOKEN_TTL_MS - 1000 * 15) / 1000;

export const SESSION_SHARE_WINDOW_MS = 1000 * 5;

// Um refresh recém-rotacionado reapresentado dentro desta janela é concorrência legítima (duas abas,
// navegação + API), não roubo. Fora dela, reuso revoga a família inteira.
export const REFRESH_ROTATION_GRACE_MS = 1000 * 10;

export const TOKEN_RETENTION_MS = 1000 * 60 * 60 * 24 * 7;

export function generateOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function isExpired(createdAt: Date, ttlMs: number): boolean {
  return Date.now() - createdAt.getTime() >= ttlMs;
}
