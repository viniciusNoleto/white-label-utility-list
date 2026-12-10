import 'server-only';

import { and, lt, or, eq, notExists, sql } from 'drizzle-orm';
import { db } from '@/libs/db';
import { accessTokens, refreshTokens } from '@/db/schema';
import { ACCESS_TOKEN_TTL_MS, REFRESH_TOKEN_TTL_MS, TOKEN_RETENTION_MS } from './tokens';

/**
 * Apaga linhas de token que não servem mais para nada.
 *
 * Com access token de 2 minutos, cada usuário ativo gera centenas de linhas por
 * dia, e nada era apagado — as tabelas cresciam sem limite e as revogações por
 * família/usuário ficavam cada vez mais lentas. Mantemos `TOKEN_RETENTION_MS`
 * de histórico (útil para investigar um incidente de sessão) e removemos o resto.
 *
 * Ordem: refresh tokens primeiro. Eles referenciam o access token com que foram
 * emitidos (ON DELETE CASCADE), então apagar um access token antes levaria junto
 * um refresh ainda válido. Por isso o access só sai quando nenhum refresh aponta
 * mais para ele.
 */
export async function cleanupExpiredTokens(now = new Date()) {
  const retentionCutoff = new Date(now.getTime() - TOKEN_RETENTION_MS);
  const refreshExpiredCutoff = new Date(now.getTime() - REFRESH_TOKEN_TTL_MS - TOKEN_RETENTION_MS);
  const accessExpiredCutoff = new Date(now.getTime() - ACCESS_TOKEN_TTL_MS - TOKEN_RETENTION_MS);

  return db.transaction(async (tx) => {
    const deletedRefresh = await tx
      .delete(refreshTokens)
      .where(or(
        and(eq(refreshTokens.is_revoked, true), lt(refreshTokens.created_at, retentionCutoff)),
        lt(refreshTokens.created_at, refreshExpiredCutoff),
      ))
      .returning({ id: refreshTokens.id });

    const deletedAccess = await tx
      .delete(accessTokens)
      .where(and(
        lt(accessTokens.created_at, accessExpiredCutoff),
        notExists(
          tx.select({ one: sql`1` }).from(refreshTokens).where(eq(refreshTokens.access_token_id, accessTokens.id)),
        ),
      ))
      .returning({ id: accessTokens.id });

    return { refreshTokens: deletedRefresh.length, accessTokens: deletedAccess.length };
  });
}
