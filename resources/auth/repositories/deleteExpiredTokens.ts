import 'server-only';

import { and, lt, or, eq, notExists, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { accessTokens, refreshTokens } from '@/db/schema';
import { ACCESS_TOKEN_TTL_MS, REFRESH_TOKEN_TTL_MS, TOKEN_RETENTION_MS } from '@/libs/auth/tokens';

// Refresh tokens primeiro: eles referenciam o access com ON DELETE CASCADE, então apagar um access
// antes levaria junto um refresh ainda válido.
export async function deleteExpiredTokensRepository(now = new Date()) {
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
