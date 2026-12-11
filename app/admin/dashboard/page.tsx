import 'server-only';

import { dehydrate, Hydrate } from '@tanstack/react-query';
import { getQueryClient, toQueryResponse } from '@/libs/queryClient';
import { verifySession } from '@/libs/auth/session';
import { ListConfig, type IListConfig } from '@/src/resources/list-config/models/ListConfig';
import { getListConfigRepository } from '@/src/resources/list-config/repositories/getListConfig';
import { GET_LIST_CONFIG_KEY } from '@/src/resources/list-config/services/getListConfig';
import { AdminDashboardView } from './view';

export default async function AdminDashboardPage() {
  const user = await verifySession();
  const queryClient = getQueryClient();

  await queryClient.fetchQuery({
    queryKey: GET_LIST_CONFIG_KEY,
    queryFn: async () => toQueryResponse(await getListConfigRepository() as IListConfig, ListConfig),
  });

  return (
    <Hydrate state={dehydrate(queryClient)}>
      <AdminDashboardView author={user.name} />
    </Hydrate>
  );
}
