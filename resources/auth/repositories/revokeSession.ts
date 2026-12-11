import 'server-only';

import { eq, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { accessTokens, refreshTokens } from '@/db/schema';
import { hashToken } from '@/libs/auth/tokens';

export async function revokeSessionRepository({ accessTokenId, refreshToken }: { accessTokenId: number | null; refreshToken: string | null }) {
  await db.transaction(async (tx) => {
    const revokedAt = sql`coalesce(${refreshTokens.revoked_at}, now())`;

    if (accessTokenId !== null) {
      await tx.update(accessTokens).set({ is_revoked: true }).where(eq(accessTokens.id, accessTokenId));
      await tx.update(refreshTokens).set({ is_revoked: true, revoked_at: revokedAt }).where(eq(refreshTokens.access_token_id, accessTokenId));
    }

    if (refreshToken) {
      await tx.update(refreshTokens).set({ is_revoked: true, revoked_at: revokedAt }).where(eq(refreshTokens.token_hash, hashToken(refreshToken)));
    }
  });
}
