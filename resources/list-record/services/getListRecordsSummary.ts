import { appClient } from '@/src/utils/appClient';
import { instantiate } from '@/src/utils/instantiate';
import { ListRecordsSummary, type IListRecordsSummary } from '../models/ListRecordsSummary';
import type { PayloadQuery } from '@/src/shared/types/api';
import type { QueryFnCtx } from '@/src/shared/types/tanstack';

export type GetListRecordsSummaryServiceFilter = {
  path: string;
  values: string[];
};

export type GetListRecordsSummaryServiceQuery = {
  group_by?: string[];
  filters?: GetListRecordsSummaryServiceFilter[];
};

export const GET_LIST_RECORDS_SUMMARY_KEY = (query: GetListRecordsSummaryServiceQuery) => ['get-list-records-summary', query];

export function getListRecordsSummaryService({ signal, query }: QueryFnCtx & PayloadQuery<GetListRecordsSummaryServiceQuery>) {
  const params = new URLSearchParams();
  const filters = (query?.filters ?? []).filter(filter => filter.values.length > 0);

  if (query?.group_by?.length) params.set('group_by', JSON.stringify(query.group_by));
  if (filters.length > 0) params.set('filters', JSON.stringify(filters));

  const qs = params.toString();

  return appClient.get<IListRecordsSummary>(`/api/list-records/summary${qs ? `?${qs}` : ''}`, { signal }).then(instantiate(ListRecordsSummary));
}
