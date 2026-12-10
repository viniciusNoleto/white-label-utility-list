import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { users } from '@/db/schema';
import { validateAccessToken } from './accessToken';
import { ACCESS_TOKEN_COOKIE } from './tokens';
import { getRequestCookie } from './cookies';
import { jsonError, MESSAGES } from '@/libs/api';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
};

export async function getApprovedUser(userId: number): Promise<AuthUser | null> {
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row || row.status !== EUserStatus.APPROVED) return null;

  return row;
}

/**
 * Checagem real (não otimista) — vai ao banco, então uma conta rejeitada/excluída
 * (ou um access token revogado) perde acesso imediatamente, não só quando o
 * access token expira.
 */
export async function getCurrentUserFromAccessToken(accessToken: string | null): Promise<AuthUser | null> {
  const valid = await validateAccessToken(accessToken);
  if (!valid) return null;

  return getApprovedUser(valid.userId);
}

/** Use em Server Components — nunca redireciona, só diz quem está logado (ou null). */
export const getSessionFromCookie = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  return getCurrentUserFromAccessToken(cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null);
});

/** Use em Server Components/layouts/pages — redireciona quando não autenticado. */
export async function verifySession(): Promise<AuthUser> {
  const session = await getSessionFromCookie();
  if (!session) redirect('/auth/login');
  return session;
}

/** Use em Server Components/layouts/pages — redireciona não-admins para a lista. */
export async function requireAdmin(): Promise<AuthUser> {
  const session = await verifySession();
  if (session.role !== EUserRole.ADMIN) redirect('/list');
  return session;
}

/**
 * Use em Route Handlers — devolve 401 JSON em vez de redirecionar.
 * O access token vem do cookie `httpOnly` (ver `libs/auth/cookies.ts`).
 */
export async function requireApiUser(request: Request) {
  const user = await getCurrentUserFromAccessToken(getRequestCookie(request, ACCESS_TOKEN_COOKIE));
  if (!user) return { user: null, response: jsonError(MESSAGES.unauthorized, 401) };
  return { user, response: null };
}

/** Use em Route Handlers — devolve 401/403 JSON em vez de redirecionar. */
export async function requireApiAdmin(request: Request) {
  const { user, response } = await requireApiUser(request);
  if (response) return { user: null, response };
  if (user.role !== EUserRole.ADMIN) return { user: null, response: jsonError(MESSAGES.forbidden, 403) };
  return { user, response: null };
}
