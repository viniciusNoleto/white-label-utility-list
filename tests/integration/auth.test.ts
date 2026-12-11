import { describe, expect, it, vi, afterEach } from 'vitest';
import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db } from '@/db/client';
import { accessTokens, refreshTokens } from '@/db/schema';
import { createSessionRepository as createSession } from '@/src/resources/auth/repositories/createSession';
import { rotateSessionRepository as rotateSession } from '@/src/resources/auth/repositories/rotateSession';
import { getValidAccessTokenRepository } from '@/src/resources/auth/repositories/getValidAccessToken';
import { deleteExpiredTokensRepository } from '@/src/resources/auth/repositories/deleteExpiredTokens';
import { hashToken, REFRESH_ROTATION_GRACE_MS, ACCESS_TOKEN_TTL_MS, TOKEN_RETENTION_MS, ACCESS_TOKEN_COOKIE_MAX_AGE_S, REFRESH_TOKEN_COOKIE } from '@/libs/auth/tokens';
import proxy from '@/proxy';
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
    expect(await getValidAccessTokenRepository(rotated.accessToken)).toMatchObject({ user_id: user.id });
  });

  it('two simultaneous rotations of the same token: exactly one wins, the other is "concurrent" and the family survives', async () => {
    const user = await createUser();
    const session = await createSession(user.id);

    const results = await Promise.all([rotateSession(session.refreshToken), rotateSession(session.refreshToken)]);

    const winners = results.filter(result => result.ok);
    const losers = results.filter(result => !result.ok);

    expect(winners).toHaveLength(1);
    expect(losers).toEqual([{ ok: false, reason: 'concurrent' }]);

    const winner = winners[0] as Extract<typeof winners[number], { ok: true }>;
    const [winnerRow] = await db.select().from(refreshTokens).where(eq(refreshTokens.token_hash, hashToken(winner.refreshToken)));
    expect(winnerRow.is_revoked).toBe(false);
  });

  it('reusing an already-rotated token after the grace window revokes the whole family (theft signal)', async () => {
    const user = await createUser();
    const session = await createSession(user.id);
    const rotated = await rotateSession(session.refreshToken);
    if (!rotated.ok) throw new Error('rotation failed');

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
  it('sets httpOnly SameSite=Lax cookies and never returns tokens in the body', async () => {
    const user = await createUser({ email: 'ana@example.com' });

    const response = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ANA@example.com ', password: 'secret123' } }));
    const body = await response.json();
    const cookies = readSetCookies(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual({ user: expect.objectContaining({ id: user.id, email: 'ana@example.com' }) });
    expect(JSON.stringify(body)).not.toMatch(/token/);

    for (const name of ['access_token', 'refresh_token']) {
      expect(cookies[name].raw).toMatch(/HttpOnly/i);
      expect(cookies[name].raw).toMatch(/SameSite=lax/i);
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

  it('access cookie expires before the access token, so a missing cookie is enough to know it is time to renew', async () => {
    await createUser({ email: 'ana@example.com' });

    const response = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ana@example.com', password: 'secret123' } }));
    const maxAge = Number(readSetCookies(response).access_token.raw.match(/Max-Age=(\d+)/i)?.[1]);

    expect(maxAge).toBe(ACCESS_TOKEN_COOKIE_MAX_AGE_S);
    expect(maxAge * 1000).toBeLessThan(ACCESS_TOKEN_TTL_MS);
  });

  it('wrong password and unknown email get the same 401', async () => {
    await createUser({ email: 'ana@example.com' });

    const wrongPassword = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ana@example.com', password: 'nope-nope' } }));
    const unknownEmail = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'ghost@example.com', password: 'nope-nope' } }));

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect((await wrongPassword.json()).message).toEqual((await unknownEmail.json()).message);
  });

  it('pending accounts cannot sign in yet (403, without session cookies)', async () => {
    await createUser({ email: 'pending@example.com', status: 'pending' });

    const response = await login(apiRequest('/api/auth/login', { method: 'POST', body: { email: 'pending@example.com', password: 'secret123' } }));

    expect(response.status).toBe(403);
    expect((await response.json()).message['en-us']).toMatch(/not been approved/);
    expect(readSetCookies(response).access_token).toBeUndefined();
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

  it('ignores client-supplied X-Forwarded-For entries when rate limiting', async () => {
    await createUser({ email: 'bia@example.com' });

    let last: Response | null = null;
    for (let attempt = 0; attempt < 11; attempt++) {
      last = await login(apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email: 'bia@example.com', password: 'wrong-pass' },
        headers: { 'x-forwarded-for': `10.0.0.${attempt}, 203.0.113.7` },
      }));
    }

    expect(last!.status).toBe(429);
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

function pageRequest(pathname: string, cookie?: string) {
  return new NextRequest(`http://localhost:3000${pathname}`, { headers: cookie ? { cookie } : {} });
}

describe('POST /api/auth/token/refresh', () => {
  it('reads the refresh token from the cookie, rotates and sets new cookies (no token in the body)', async () => {
    const { cookie, user, session } = await createAuthenticated();

    const response = await refresh(apiRequest('/api/auth/token/refresh', { method: 'POST', cookie }));
    const body = await response.json();
    const cookies = readSetCookies(response);

    expect(response.status).toBe(200);
    expect(body.data.user.id).toBe(user.id);
    expect(JSON.stringify(body)).not.toMatch(/token/i);
    expect(cookies.refresh_token.value).not.toBe(session.refreshToken);
    expect(cookies.refresh_token.raw).toMatch(/HttpOnly/i);
    expect(await getValidAccessTokenRepository(cookies.access_token.value)).toMatchObject({ user_id: user.id });
  });

  it('several requests that got 401 together share one rotation: all get 200 and the same new pair', async () => {
    const { cookie } = await createAuthenticated();

    const responses = await Promise.all([1, 2, 3].map(() => refresh(apiRequest('/api/auth/token/refresh', { method: 'POST', cookie }))));

    expect(responses.map(response => response.status)).toEqual([200, 200, 200]);
    expect(new Set(responses.map(response => readSetCookies(response).refresh_token.value)).size).toBe(1);
  });

  it('answers 409 (not 401) when another replica just rotated the same token, without clearing cookies', async () => {
    const { cookie, session } = await createAuthenticated();

    expect(await rotateSession(session.refreshToken)).toMatchObject({ ok: true });

    const response = await refresh(apiRequest('/api/auth/token/refresh', { method: 'POST', cookie }));

    expect(response.status).toBe(409);
    expect(readSetCookies(response).refresh_token).toBeUndefined();
  });

  it('401 and clears cookies when there is no refresh cookie or it is dead', async () => {
    const missing = await refresh(apiRequest('/api/auth/token/refresh', { method: 'POST' }));
    const dead = await refresh(apiRequest('/api/auth/token/refresh', { method: 'POST', cookie: `${REFRESH_TOKEN_COOKIE}=does-not-exist` }));

    expect(missing.status).toBe(401);
    expect(dead.status).toBe(401);
    expect(readSetCookies(missing).refresh_token.raw).toMatch(/Max-Age=0/i);
    expect(readSetCookies(dead).refresh_token.raw).toMatch(/Max-Age=0/i);
  });
});

describe('proxy (session renewal on page navigation)', () => {
  it('does nothing while the access cookie exists (no DB hit on the hot path)', async () => {
    const { cookie } = await createAuthenticated();

    const response = await proxy(pageRequest('/list', cookie));

    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('rotates when only the refresh cookie is left: new cookies for the browser and for the current request', async () => {
    const { session, user } = await createAuthenticated();

    const response = await proxy(pageRequest('/list', `${REFRESH_TOKEN_COOKIE}=${session.refreshToken}`));
    const cookies = readSetCookies(response);

    expect(cookies.access_token.value).not.toBe('');
    expect(cookies.refresh_token.value).not.toBe(session.refreshToken);
    expect(await getValidAccessTokenRepository(cookies.access_token.value)).toMatchObject({ user_id: user.id });
    expect(response.headers.get('x-middleware-request-cookie')).toContain(cookies.access_token.value);
  });

  it('two pages opened together with the same refresh cookie share one rotation (nobody is logged out)', async () => {
    const { session } = await createAuthenticated();
    const cookie = `${REFRESH_TOKEN_COOKIE}=${session.refreshToken}`;

    const [a, b] = await Promise.all([proxy(pageRequest('/list', cookie)), proxy(pageRequest('/admin/settings', cookie))]);

    expect(readSetCookies(a).refresh_token.value).toBe(readSetCookies(b).refresh_token.value);
    expect(readSetCookies(a).refresh_token.raw).not.toMatch(/Max-Age=0/i);
  });

  it('clears the cookies when the refresh token is dead', async () => {
    const response = await proxy(pageRequest('/list', `${REFRESH_TOKEN_COOKIE}=does-not-exist`));

    expect(readSetCookies(response).refresh_token.raw).toMatch(/Max-Age=0/i);
  });

  it('does not touch API calls: there the client gets 401 and calls the refresh route', async () => {
    const { session } = await createAuthenticated();

    for (const pathname of ['/api/list-records', '/api/auth/logout']) {
      const response = await proxy(pageRequest(pathname, `${REFRESH_TOKEN_COOKIE}=${session.refreshToken}`));
      expect(response.headers.getSetCookie()).toEqual([]);
    }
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
    expect(await getValidAccessTokenRepository(session.accessToken)).toBeNull();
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

describe('deleteExpiredTokensRepository', () => {
  it('deletes old revoked tokens but keeps live sessions', async () => {
    const user = await createUser();
    const live = await createSession(user.id);
    const old = await createSession(user.id);
    const rotated = await rotateSession(old.refreshToken);
    if (!rotated.ok) throw new Error('rotation failed');

    const longAgo = new Date(Date.now() - TOKEN_RETENTION_MS - ACCESS_TOKEN_TTL_MS - 60_000);
    await db.update(refreshTokens).set({ created_at: longAgo }).where(eq(refreshTokens.token_hash, hashToken(old.refreshToken)));
    await db.update(accessTokens).set({ created_at: longAgo }).where(eq(accessTokens.token_hash, hashToken(old.accessToken)));

    const result = await deleteExpiredTokensRepository();

    expect(result.refreshTokens).toBe(1);
    expect(result.accessTokens).toBe(1);
    expect(await rotateSession(live.refreshToken)).toMatchObject({ ok: true });
  });
});
