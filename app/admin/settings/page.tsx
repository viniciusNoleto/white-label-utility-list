import 'server-only';

import { dehydrate, Hydrate } from '@tanstack/react-query';
import { getQueryClient, toQueryResponse } from '@/libs/queryClient';
import { InternalList, type IInternalList } from '@/src/resources/internal-list/models/InternalList';
import { ObjectModel, type IObject } from '@/src/resources/object/models/Object';
import { getListFieldsRepository } from '@/src/resources/list-field/repositories/getListFields';
import { getListColumnsRepository } from '@/src/resources/list-column/repositories/getListColumns';
import { getInternalListsRepository } from '@/src/resources/internal-list/repositories/getInternalLists';
import { getObjectsRepository } from '@/src/resources/object/repositories/getObjects';
import { GET_LIST_FIELDS_KEY } from '@/src/resources/list-field/services/getListFields';
import { GET_LIST_COLUMNS_KEY } from '@/src/resources/list-column/services/getListColumns';
import { GET_INTERNAL_LISTS_KEY } from '@/src/resources/internal-list/services/getInternalLists';
import { GET_OBJECTS_KEY } from '@/src/resources/object/services/getObjects';
import { parseSettingsTab } from './_components/settingsTab';
import { AdminSettingsView } from './view';

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.fetchQuery({ queryKey: GET_LIST_FIELDS_KEY, queryFn: async () => toQueryResponse(await getListFieldsRepository()) }),
    queryClient.fetchQuery({ queryKey: GET_LIST_COLUMNS_KEY, queryFn: async () => toQueryResponse(await getListColumnsRepository()) }),
    queryClient.fetchQuery({ queryKey: GET_INTERNAL_LISTS_KEY, queryFn: async () => toQueryResponse(await getInternalListsRepository() as IInternalList[], InternalList) }),
    queryClient.fetchQuery({ queryKey: GET_OBJECTS_KEY, queryFn: async () => toQueryResponse(await getObjectsRepository() as IObject[], ObjectModel) }),
  ]);

  return (
    <Hydrate state={dehydrate(queryClient)}>
      <AdminSettingsView initialTab={parseSettingsTab(tab)} />
    </Hydrate>
  );
}
