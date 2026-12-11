import { appClient } from '@/src/utils/appClient';

export function rejectUserService({ userId }: { userId: number }) {
  return appClient.patch<null>(`/api/admin/users/${userId}/reject`, { body: {} });
}
