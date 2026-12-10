import 'server-only';

import { randomUUID } from 'crypto';
import { and, eq, sql } from 'drizzle-orm';
import { db, type DbExecutor } from '@/libs/db';
import { refreshTokens } from '@/db/schema';
import { createAccessToken, revokeAccessTokenById } from './accessToken';
import { generateOpaqueToken, hashToken, isExpired, REFRESH_TOKEN_TTL_MS, REFRESH_ROTATION_GRACE_MS } from './tokens';

export type IssuedSession = {
  userId: number;
  accessToken: string;
  refreshToken: string;
};

async function issueTokenPair(executor: DbExecutor, userId: number, familyId: string): Promise<IssuedSession> {
  const accessToken = await createAccessToken(userId, executor);
  const refreshToken = generateOpaqueToken();

  await executor.insert(refreshTokens).values({
    user_id: userId,
    access_token_id: accessToken.id,
    family_id: familyId,
    token_hash: hashToken(refreshToken),
  });

  return { userId, accessToken: accessToken.token, refreshToken };
}

/** Login: emite um par access+refresh novo, iniciando uma família nova. */
export function createSession(userId: number): Promise<IssuedSession> {
  return db.transaction(tx => issueTokenPair(tx, userId, randomUUID()));
}

export type RotateResult =
  | { ok: true; userId: number; accessToken: string; refreshToken: string }
  | { ok: false; reason: 'not_found' | 'expired' | 'reused' | 'concurrent' };

/**
 * Rotaciona um refresh token: o token apresentado é revogado e um novo par
 * access+refresh é emitido na mesma família (`family_id`).
 *
 * A troca é atômica. Em vez de "SELECT → checa is_revoked → UPDATE" (onde duas
 * requisições simultâneas passavam juntas pela checagem), o token é *reivindicado*
 * com um único `UPDATE ... WHERE is_revoked = false RETURNING`. O Postgres
 * garante que só uma transação consegue mudar a linha; a outra recebe zero linhas.
 *
 * Quem perde a corrida cai em um de dois casos:
 * - o token foi rotacionado há menos de `REFRESH_ROTATION_GRACE_MS`: é uma
 *   requisição concorrente legítima (duas abas, proxy + client). Responde
 *   `concurrent` sem punir ninguém — o chamador repete a requisição, que já
 *   sai com os cookies novos;
 * - fora da janela: é reuso de um token antigo (sinal de roubo) e a família
 *   inteira é revogada.
 */
export function rotateSession(refreshToken: string): Promise<RotateResult> {
  const tokenHash = hashToken(refreshToken);

  return db.transaction(async (tx): Promise<RotateResult> => {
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

    // O token já foi revogado pelo UPDATE acima; expirado simplesmente não gera par novo.
    if (isExpired(claimed.created_at, REFRESH_TOKEN_TTL_MS)) return { ok: false, reason: 'expired' };

    const issued = await issueTokenPair(tx, claimed.user_id, claimed.family_id);

    return { ok: true, ...issued };
  });
}

export async function revokeRefreshToken(refreshToken: string): Promise<void> {
  await db
    .update(refreshTokens)
    .set({ is_revoked: true, revoked_at: sql`coalesce(${refreshTokens.revoked_at}, now())` })
    .where(eq(refreshTokens.token_hash, hashToken(refreshToken)));
}

/** Logout: revoga o access token e o(s) refresh token(s) emitidos com ele. */
export async function revokeSessionByAccessTokenId(accessTokenId: number): Promise<void> {
  await db.transaction(async (tx) => {
    await revokeAccessTokenById(accessTokenId, tx);
    await tx
      .update(refreshTokens)
      .set({ is_revoked: true, revoked_at: sql`coalesce(${refreshTokens.revoked_at}, now())` })
      .where(eq(refreshTokens.access_token_id, accessTokenId));
  });
}

/** Usado por rejeição/exclusão de usuário (admin) — revoga todo refresh já emitido para ele. */
export async function revokeAllRefreshTokensForUser(userId: number, executor: DbExecutor = db): Promise<void> {
  await executor
    .update(refreshTokens)
    .set({ is_revoked: true, revoked_at: sql`coalesce(${refreshTokens.revoked_at}, now())` })
    .where(eq(refreshTokens.user_id, userId));
}
