import { randomBytes, createHash } from 'crypto';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

export const ACCESS_TOKEN_TTL_MS = 1000 * 60 * 2; // 2 minutos
export const REFRESH_TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 dias (~1 mês)

/**
 * Janela em que um refresh token recém-rotacionado ainda é tratado como
 * "requisição concorrente legítima" e não como reuso (roubo).
 *
 * Duas abas, ou uma navegação (proxy) e uma chamada de API ao mesmo tempo,
 * enviam o mesmo refresh token: só uma ganha a rotação. A outra chega
 * milissegundos depois com um token já trocado. Sem essa janela, o servidor
 * concluiria "reuso" e derrubaria a família inteira — deslogando um usuário
 * legítimo. Fora da janela, reuso continua revogando a família.
 */
export const REFRESH_ROTATION_GRACE_MS = 1000 * 10;

/** Retenção de linhas de token já mortas antes de a limpeza apagá-las (auditoria/investigação de incidente). */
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
