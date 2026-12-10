import 'server-only';

import { eq } from 'drizzle-orm';
import { db, type DbExecutor } from '@/libs/db';
import { accessTokens } from '@/db/schema';
import { generateOpaqueToken, hashToken, isExpired, ACCESS_TOKEN_TTL_MS } from './tokens';

export async function createAccessToken(userId: number, executor: DbExecutor = db): Promise<{ id: number; token: string }> {
  const token = generateOpaqueToken();

  const [row] = await executor
    .insert(accessTokens)
    .values({ user_id: userId, token_hash: hashToken(token) })
    .returning({ id: accessTokens.id });

  return { id: row.id, token };
}

export type ValidAccessToken = { id: number; userId: number };

/**
 * Valida um access token (hash -> banco). Token expirado é tratado como
 * inválido; a linha fica para a rotina de limpeza (`libs/auth/cleanup.ts`)
 * em vez de ser atualizada aqui — assim o caminho de leitura de toda
 * requisição autenticada não faz escrita no banco.
 */
export async function validateAccessToken(token: string | null): Promise<ValidAccessToken | null> {
  if (!token) return null;

  const [row] = await db
    .select({ id: accessTokens.id, user_id: accessTokens.user_id, is_revoked: accessTokens.is_revoked, created_at: accessTokens.created_at })
    .from(accessTokens)
    .where(eq(accessTokens.token_hash, hashToken(token)))
    .limit(1);

  if (!row || row.is_revoked || isExpired(row.created_at, ACCESS_TOKEN_TTL_MS)) return null;

  return { id: row.id, userId: row.user_id };
}

export async function revokeAccessTokenById(id: number, executor: DbExecutor = db): Promise<void> {
  await executor.update(accessTokens).set({ is_revoked: true }).where(eq(accessTokens.id, id));
}

/** Usado por rejeição/exclusão de usuário (admin) — revoga todo acesso já emitido para ele. */
export async function revokeAllAccessTokensForUser(userId: number, executor: DbExecutor = db): Promise<void> {
  await executor.update(accessTokens).set({ is_revoked: true }).where(eq(accessTokens.user_id, userId));
}
