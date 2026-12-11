import 'server-only';

import { dehydrate, Hydrate } from '@tanstack/react-query';
import { getQueryClient, toQueryResponse } from '@/libs/queryClient';
import { ListConfig, type IListConfig } from '@/src/resources/list-config/models/ListConfig';
import { getListConfigRepository } from '@/src/resources/list-config/repositories/getListConfig';
import { GET_LIST_CONFIG_KEY } from '@/src/resources/list-config/services/getListConfig';
import { ListView } from './view';

export default async function ListPage() {
  const queryClient = getQueryClient();

  await queryClient.fetchQuery({
    queryKey: GET_LIST_CONFIG_KEY,
    queryFn: async () => toQueryResponse(await getListConfigRepository() as IListConfig, ListConfig),
  });

  return (
    <Hydrate state={dehydrate(queryClient)}>
      <ListView />
    </Hydrate>
  );
}
