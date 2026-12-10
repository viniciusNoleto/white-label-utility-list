import { appClient } from '@/src/utils/appClient';

export function deleteUserService({ userId }: { userId: number }) {
  return appClient.delete<null>(`/api/admin/users/${userId}`);
}
