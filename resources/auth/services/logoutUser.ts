import { appClient } from '@/src/utils/appClient';

/** O refresh token é lido do cookie httpOnly pelo servidor — não há corpo a enviar. */
export function logoutUserService() {
  return appClient.post<null>('/api/auth/logout', { body: {} });
}
