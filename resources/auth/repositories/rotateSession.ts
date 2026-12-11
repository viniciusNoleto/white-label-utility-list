import 'server-only';

import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { refreshTokens } from '@/db/schema';
import { hashToken, isExpired, REFRESH_ROTATION_GRACE_MS, REFRESH_TOKEN_TTL_MS } from '@/libs/auth/tokens';
import { issueTokenPairRepository, type IssuedSession } from './createSession';

export type RotateSessionResult =
  | ({ ok: true } & IssuedSession)
  | { ok: false; reason: 'not_found' | 'expired' | 'reused' | 'concurrent' };

// O token é reivindicado com um único UPDATE ... WHERE is_revoked = false: só uma requisição vence.
// Quem perde: dentro de REFRESH_ROTATION_GRACE_MS é concorrência legítima (`concurrent`);
// fora dela é reuso de token antigo (sinal de roubo) e a família inteira é revogada.
export function rotateSessionRepository(refreshToken: string): Promise<RotateSessionResult> {
  const tokenHash = hashToken(refreshToken);

  return db.transaction(async (tx): Promise<RotateSessionResult> => {
    const [claimed] = await tx
      .update(refreshTokens)
      .set({ is_revoked: true, revoked_at: new Date() })
      .where(and(eq(refreshTokens.token_hash, tokenHash), eq(refreshTokens.is_revoked, false)))
      .returning();

    if (!claimed) {
      const [row] = await tx
        .select({ family_id: refreshTokens.family_id, revoked_at: refreshTokens.revoked_at })
        .from(refreshTokens)
        .where(eq(refreshTokens.token_hash, tokenHash))
        .limit(1);

      if (!row) return { ok: false, reason: 'not_found' };

      if (row.revoked_at && Date.now() - row.revoked_at.getTime() < REFRESH_ROTATION_GRACE_MS) {
        return { ok: false, reason: 'concurrent' };
      }

      await tx
        .update(refreshTokens)
        .set({ is_revoked: true, revoked_at: sql`coalesce(${refreshTokens.revoked_at}, now())` })
        .where(eq(refreshTokens.family_id, row.family_id));

      return { ok: false, reason: 'reused' };
    }

    if (isExpired(claimed.created_at, REFRESH_TOKEN_TTL_MS)) return { ok: false, reason: 'expired' };

    const issued = await issueTokenPairRepository(claimed.user_id, claimed.family_id, tx);

    return { ok: true, ...issued };
  });
}
