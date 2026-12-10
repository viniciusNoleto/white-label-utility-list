import { describe, expect, it, vi, afterEach } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { accessTokens, refreshTokens } from '@/db/schema';
import { createSession, rotateSession } from '@/libs/auth/refreshToken';
import { validateAccessToken } from '@/libs/auth/accessToken';
import { cleanupExpiredTokens } from '@/libs/auth/cleanup';
import { hashToken, REFRESH_ROTATION_GRACE_MS, ACCESS_TOKEN_TTL_MS, TOKEN_RETENTION_MS } from '@/libs/auth/tokens';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as refresh } from '@/app/api/auth/token/refresh/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { POST as register } from '@/app/api/auth/register/route';
import { GET as listRecords } from '@/app/api/list-records/route';
import { apiRequest, createAuthenticated, createUser, readSetCookies } from './helpers';

afterEach(() => {
  vi.useRealTimers();
});

describe('rotateSession', () => {
  it('rotates: the presented token is revoked and a new pair is issued in the same family', async () => {
    const user = await createUser();
    const session = await createSession(user.id);

    const rotated = await rotateSession(session.refreshToken);

    expect(rotated.ok).toBe(true);
    if (!rotated.ok) return;

    const [oldRow] = await db.select().from(refreshTokens).where(eq(refreshTokens.token_hash, hashToken(session.refreshToken)));
    const [newRow] = await db.select().from(refreshTokens).where(eq(refreshTokens.token_hash, hashToken(rotated.refreshToken)));

    expect(oldRow.is_revoked).toBe(true);
    expect(oldRow.revoked_at).not.toBeNull();
    expect(newRow.is_revoked).toBe(false);
    expect(newRow.family_id).toBe(oldRow.family_id);
    expect(await validateAccessToken(rotated.accessToken)).toMatchObject({ userId: user.id });
  });

  it('two simultaneous rotations of the same token: exactly one wins, the other is "concurrent" and the family survives', async () => {
    const user = await createUser();
    const session = await createSession(user.id);

    const results = await Promise.all([rotateSession(session.refreshToken), rotateSession(session.refreshToken)]);

    const winners = results.filter(result => result.ok);
    const losers = results.filter(result => !result.ok);

    expect(winners).toHaveLength(1);
    expect(losers).toEqual([{ ok: false, reason: 'concurrent' }]);

    // O par emitido para o vencedor continua válido — ninguém foi deslogado.
    const winner = winners[0] as Extract<typeof winners[number], { ok: true }>;
    const [winnerRow] = await db.select().from(refreshTokens).where(eq(refreshTokens.token_hash, hashToken(winner.refreshToken)));
    expect(winnerRow.is_revoked).toBe(false);
  });

  it('reusing an already-rotated token after the grace window revokes the whole family (theft signal)', async () => {
    const user = await createUser();
    const session = await createSession(user.id);
    const rotated = await rotateSession(session.refreshToken);
    if (!rotated.ok) throw new Error('rotation failed');

    // Simula o token antigo sendo reapresentado bem depois da rotação.
    await db
      .update(refreshTokens)
      .set({ revoked_at: new Date(Date.now() - REFRESH_ROTATION_GRACE_MS - 1000) })
      .where(eq(refreshTokens.token_hash, hashToken(session.refreshToken)));

    expect(await rotateSession(session.refreshToken)).toEqual({ ok: false, reason: 'reused' });

    const family = await db.select().from(refreshTokens).where(eq(refreshTokens.user_id, user.id));
    expect(family.every(row => row.is_revoked)).toBe(true);
    expect(await rotateSession(rotated.refreshToken)).toMatchObject({ ok: false });
  });

  it('expired refresh token does not issue a new pair', async () => {
    const user = await createUser();
    const session = await createSession(user.id);

    await db
      .update(refreshTokens)
      .set({ created_at: new Date('2000-01-01') })
      .where(eq(refreshTokens.token_hash, hashToken(session.refreshToken)));

    expect(await rotateSession(session.refreshToken)).toEqual({ ok: false, reason: 'expired' });
  });

  it('unknown token is not_found', async () => {
    expect(await rotateSession('does-not-exist')).toEqual({ ok: false, reason: 'not_found' });
  });
});

describe('POST /api/auth/login', () => {
  it('sets httpOnly SameSite=Strict cookies and never returns tokens in the body', async () => {
    const user = await createUser({ email: 'ana@example.com' });

    const response = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ANA@example.com ', password: 'secret123' } }));
    const body = await response.json();
    const cookies = readSetCookies(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual({ user: expect.objectContaining({ id: user.id, email: 'ana@example.com' }) });
    expect(JSON.stringify(body)).not.toMatch(/token/);

    for (const name of ['access_token', 'refresh_token']) {
      expect(cookies[name].raw).toMatch(/HttpOnly/i);
      expect(cookies[name].raw).toMatch(/SameSite=strict/i);
      // Requisição HTTP sem X-Forwarded-Proto: cookie sem Secure (senão o browser descartaria em homolog HTTP).
      expect(cookies[name].raw).not.toMatch(/Secure/i);
    }
  });

  it('marks cookies Secure when the request came through HTTPS (nginx X-Forwarded-Proto)', async () => {
    await createUser({ email: 'ana@example.com' });

    const response = await login(apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'ana@example.com', password: 'secret123' },
      headers: { 'x-forwarded-proto': 'https' },
    }));

    expect(readSetCookies(response).access_token.raw).toMatch(/Secure/i);
  });

  it('wrong password and unknown email get the same 401', async () => {
    await createUser({ email: 'ana@example.com' });

    const wrongPassword = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ana@example.com', password: 'nope-nope' } }));
    const unknownEmail = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ghost@example.com', password: 'nope-nope' } }));

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect((await wrongPassword.json()).message).toEqual((await unknownEmail.json()).message);
  });

  it('pending and rejected accounts get distinct messages', async () => {
    await createUser({ email: 'pending@example.com', status: 'pending' });
    await createUser({ email: 'rejected@example.com', status: 'rejected' });

    const pending = await (await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'pending@example.com', password: 'secret123' } }))).json();
    const rejected = await (await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'rejected@example.com', password: 'secret123' } }))).json();

    expect(pending.message['en-us']).toMatch(/not been approved/);
    expect(rejected.message['en-us']).toMatch(/rejected/);
  });

  it('rate limits brute force on one account with 429 + Retry-After', async () => {
    await createUser({ email: 'ana@example.com' });

    let last: Response | null = null;
    for (let attempt = 0; attempt < 11; attempt++) {
      last = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ana@example.com', password: 'wrong-pass' } }));
    }

    expect(last!.status).toBe(429);
    expect(Number(last!.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});

describe('POST /api/auth/register', () => {
  it('requires accepting the privacy notice and records when it was accepted', async () => {
    const withoutConsent = await register(apiRequest('/api/auth/register', { method: 'POST', body: { name: 'Bia', email: 'bia@example.com', password: 'secret123' } }));
    expect(withoutConsent.status).toBe(422);

    const withConsent = await register(apiRequest('/api/auth/register', { method: 'POST', body: { name: 'Bia', email: 'bia@example.com', password: 'secret123', privacy_accepted: true } }));
    expect(withConsent.status).toBe(201);

    const duplicated = await register(apiRequest('/api/auth/register', { method: 'POST', body: { name: 'Bia', email: 'BIA@example.com', password: 'secret123', privacy_accepted: true } }));
    expect(duplicated.status).toBe(409);
  });
});

describe('POST /api/auth/token/refresh', () => {
  it('reads the refresh token from the cookie, rotates and sets new cookies', async () => {
    const { cookie, user } = await createAuthenticated();

    const response = await refresh(apiRequest('/api/auth/token/refresh', { method: 'POST', cookie }));
    const cookies = readSetCookies(response);

    expect(response.status).toBe(200);
    expect((await response.json()).data.user.id).toBe(user.id);
    expect(cookies.access_token.value).not.toBe('');
    expect(cookies.refresh_token.raw).toMatch(/HttpOnly/i);
  });

  it('answers 409 (not 401) to the loser of a concurrent refresh, without clearing cookies', async () => {
    const { cookie } = await createAuthenticated();

    const [a, b] = await Promise.all([
      refresh(apiRequest('/api/auth/token/refresh', { method: 'POST', cookie })),
      refresh(apiRequest('/api/auth/token/refresh', { method: 'POST', cookie })),
    ]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([200, 409]);

    const loser = a.status === 409 ? a : b;
    expect(readSetCookies(loser).refresh_token).toBeUndefined();
  });

  it('401 and clears cookies when there is no refresh cookie', async () => {
    const response = await refresh(apiRequest('/api/auth/token/refresh', { method: 'POST' }));

    expect(response.status).toBe(401);
    expect(readSetCookies(response).refresh_token.raw).toMatch(/Max-Age=0/i);
  });
});

describe('cookie-authenticated API and logout', () => {
  it('API routes authenticate via the access cookie and ignore Authorization headers', async () => {
    const { cookie, session } = await createAuthenticated();

    expect((await listRecords(apiRequest('/api/list-records', { cookie }))).status).toBe(200);
    expect((await listRecords(apiRequest('/api/list-records', { headers: { Authorization: `Bearer ${session.accessToken}` } }))).status).toBe(401);
  });

  it('logout revokes both tokens and clears the cookies', async () => {
    const { cookie, session } = await createAuthenticated();

    const response = await logout(apiRequest('/api/auth/logout', { method: 'POST', cookie, body: {} }));

    expect(response.status).toBe(200);
    expect(await validateAccessToken(session.accessToken)).toBeNull();
    expect(await rotateSession(session.refreshToken)).toMatchObject({ ok: false });
    expect(readSetCookies(response).access_token.raw).toMatch(/Max-Age=0/i);
  });

  it('expired access token is rejected', async () => {
    const { cookie, session } = await createAuthenticated();

    await db
      .update(accessTokens)
      .set({ created_at: new Date(Date.now() - ACCESS_TOKEN_TTL_MS - 1000) })
      .where(eq(accessTokens.token_hash, hashToken(session.accessToken)));

    expect((await listRecords(apiRequest('/api/list-records', { cookie }))).status).toBe(401);
  });
});

describe('cleanupExpiredTokens', () => {
  it('deletes old revoked tokens but keeps live sessions', async () => {
    const user = await createUser();
    const live = await createSession(user.id);
    const old = await createSession(user.id);
    const rotated = await rotateSession(old.refreshToken);
    if (!rotated.ok) throw new Error('rotation failed');

    const longAgo = new Date(Date.now() - TOKEN_RETENTION_MS - ACCESS_TOKEN_TTL_MS - 60_000);
    await db.update(refreshTokens).set({ created_at: longAgo }).where(eq(refreshTokens.token_hash, hashToken(old.refreshToken)));
    await db.update(accessTokens).set({ created_at: longAgo }).where(eq(accessTokens.token_hash, hashToken(old.accessToken)));

    const result = await cleanupExpiredTokens();

    expect(result.refreshTokens).toBe(1);
    expect(result.accessTokens).toBe(1);
    expect(await rotateSession(live.refreshToken)).toMatchObject({ ok: true });
  });
});
