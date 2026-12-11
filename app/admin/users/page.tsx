import 'server-only';

import { dehydrate, Hydrate } from '@tanstack/react-query';
import { requireAdmin } from '@/libs/auth/session';
import { getQueryClient, toQueryResponse } from '@/libs/queryClient';
import { getUsersRepository } from '@/src/resources/user/repositories/getUsers';
import { GET_USERS_KEY } from '@/src/resources/user/services/getUsers';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';
import { parseUsersTab } from './_components/usersTab';
import { AdminUsersView } from './view';

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const currentUser = await requireAdmin();
  const { tab } = await searchParams;
  const queryClient = getQueryClient();

  await Promise.all([EUserStatus.APPROVED, EUserStatus.PENDING].map(status => queryClient.fetchQuery({
    queryKey: GET_USERS_KEY(status),
    queryFn: async () => toQueryResponse(await getUsersRepository({ status })),
  })));

  return (
    <Hydrate state={dehydrate(queryClient)}>
      <AdminUsersView
        currentUserId={currentUser.id}
        initialTab={parseUsersTab(tab)}
      />
    </Hydrate>
  );
}
