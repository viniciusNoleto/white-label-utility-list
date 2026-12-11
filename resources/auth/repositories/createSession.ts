import 'server-only';

import { randomUUID } from 'crypto';
import { db, type DbExecutor } from '@/db/client';
import { accessTokens, refreshTokens } from '@/db/schema';
import { generateOpaqueToken, hashToken } from '@/libs/auth/tokens';

export type IssuedSession = {
  userId: number;
  accessToken: string;
  refreshToken: string;
};

export async function issueTokenPairRepository(userId: number, familyId: string, executor: DbExecutor = db): Promise<IssuedSession> {
  const accessToken = generateOpaqueToken();
  const refreshToken = generateOpaqueToken();

  const [access] = await executor
    .insert(accessTokens)
    .values({ user_id: userId, token_hash: hashToken(accessToken) })
    .returning({ id: accessTokens.id });

  await executor.insert(refreshTokens).values({
    user_id: userId,
    access_token_id: access.id,
    family_id: familyId,
    token_hash: hashToken(refreshToken),
  });

  return { userId, accessToken, refreshToken };
}

export function createSessionRepository(userId: number): Promise<IssuedSession> {
  return db.transaction(tx => issueTokenPairRepository(userId, randomUUID(), tx));
}
