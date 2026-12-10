import { db } from '@/libs/db';
import { users } from '@/db/schema';
import { hashPassword } from '@/libs/auth/password';
import { createSession } from '@/libs/auth/refreshToken';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '@/libs/auth/tokens';

export const BASE_URL = 'http://localhost:3000';

export async function createUser(overrides: Partial<typeof users.$inferInsert> = {}) {
  const [user] = await db.insert(users).values({
    name: 'Ana',
    email: `ana-${Math.random().toString(36).slice(2)}@example.com`,
    password_hash: await hashPassword('secret123'),
    role: 'user',
    status: 'approved',
    ...overrides,
  }).returning();

  return user;
}

/** Cria um usuário com sessão e devolve o header Cookie pronto para as requisições. */
export async function createAuthenticated(overrides: Partial<typeof users.$inferInsert> = {}) {
  const user = await createUser(overrides);
  const session = await createSession(user.id);

  return {
    user,
    session,
    cookie: `${ACCESS_TOKEN_COOKIE}=${session.accessToken}; ${REFRESH_TOKEN_COOKIE}=${session.refreshToken}`,
  };
}

export function apiRequest(pathname: string, { method = 'GET', cookie, body, headers = {} }: { method?: string; cookie?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  return new Request(`${BASE_URL}${pathname}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export function routeParams<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

/** Lê os Set-Cookie de uma resposta como mapa nome → { value, attributes }. */
export function readSetCookies(response: Response) {
  const cookies: Record<string, { value: string; raw: string }> = {};

  for (const raw of response.headers.getSetCookie()) {
    const [pair] = raw.split(';');
    const [name, ...value] = pair.split('=');
    cookies[name.trim()] = { value: value.join('='), raw };
  }

  return cookies;
}
