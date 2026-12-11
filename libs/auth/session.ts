import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { jsonError, MESSAGES } from '@/libs/api';
import { getRequestCookie } from '@/libs/auth/cookies';
import { ACCESS_TOKEN_COOKIE, SESSION_SHARE_WINDOW_MS } from '@/libs/auth/tokens';
import { getValidAccessTokenRepository } from '@/src/resources/auth/repositories/getValidAccessToken';
import { rotateSessionRepository, type RotateSessionResult } from '@/src/resources/auth/repositories/rotateSession';
import { getUserByIdRepository } from '@/src/resources/user/repositories/getUserById';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';
import type { IAuthUser } from '@/src/resources/auth/models/AuthUser';

export async function getAuthUserFromAccessToken(accessToken: string | null): Promise<IAuthUser | null> {
  const valid = await getValidAccessTokenRepository(accessToken);
  if (!valid) return null;

  const user = await getUserByIdRepository(valid.user_id);
  if (!user || user.status !== EUserStatus.APPROVED) return null;

  return { id: user.id, name: user.name, email: user.email, role: user.role as IAuthUser['role'], status: user.status as IAuthUser['status'] };
}

export const getSessionFromCookie = cache(async (): Promise<IAuthUser | null> => {
  const cookieStore = await cookies();

  return getAuthUserFromAccessToken(cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null);
});

export async function verifySession(): Promise<IAuthUser> {
  const session = await getSessionFromCookie();
  if (!session) redirect('/auth/login');
  return session;
}

export async function requireAdmin(): Promise<IAuthUser> {
  const session = await verifySession();
  if (session.role !== EUserRole.ADMIN) redirect('/list');
  return session;
}

export async function requireApiUser(request: Request) {
  const user = await getAuthUserFromAccessToken(getRequestCookie(request, ACCESS_TOKEN_COOKIE));
  if (!user) return { user: null, response: jsonError(MESSAGES.unauthorized, 401) };
  return { user, response: null };
}

export async function requireApiAdmin(request: Request) {
  const { user, response } = await requireApiUser(request);
  if (response) return { user: null, response };
  if (user.role !== EUserRole.ADMIN) return { user: null, response: jsonError(MESSAGES.forbidden, 403) };
  return { user, response: null };
}

const globalForSession = globalThis as typeof globalThis & { __wlulRefreshes?: Map<string, Promise<RotateSessionResult>> };

const refreshes = globalForSession.__wlulRefreshes ??= new Map();

// Requisições simultâneas com o mesmo refresh (várias abas) compartilham a mesma rotação e o mesmo par novo.
// Sem isso a segunda apresentaria um token já trocado e a família inteira seria revogada como reuso.
export function refreshSessionOnce(refreshToken: string): Promise<RotateSessionResult> {
  const pending = refreshes.get(refreshToken);
  if (pending) return pending;

  const promise = rotateSessionRepository(refreshToken);

  refreshes.set(refreshToken, promise);

  promise
    .catch(() => null)
    .finally(() => setTimeout(() => refreshes.delete(refreshToken), SESSION_SHARE_WINDOW_MS).unref?.());

  return promise;
}
