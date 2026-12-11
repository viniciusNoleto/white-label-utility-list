import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { accessTokens } from '@/db/schema';
import { ACCESS_TOKEN_TTL_MS, hashToken, isExpired } from '@/libs/auth/tokens';

export type ValidAccessToken = { id: number; user_id: number };

export async function getValidAccessTokenRepository(token: string | null): Promise<ValidAccessToken | null> {
  if (!token) return null;

  const [row] = await db
    .select({ id: accessTokens.id, user_id: accessTokens.user_id, is_revoked: accessTokens.is_revoked, created_at: accessTokens.created_at })
    .from(accessTokens)
    .where(eq(accessTokens.token_hash, hashToken(token)))
    .limit(1);

  if (!row || row.is_revoked || isExpired(row.created_at, ACCESS_TOKEN_TTL_MS)) return null;

  return { id: row.id, user_id: row.user_id };
}
