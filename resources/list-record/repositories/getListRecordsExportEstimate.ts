import 'server-only';

import { count } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns, listRecords } from '@/db/schema';
import type { ListRecordsFilter } from '@/libs/list-records-filter';
import { getListRecordsFilterConditionRepository } from './getListRecordsFilterCondition';

export async function getListRecordsExportEstimateRepository(filters: ListRecordsFilter[]) {
  const where = await getListRecordsFilterConditionRepository(filters);

  const [[{ value: rowCount }], [{ value: columnCount }]] = await Promise.all([
    db.select({ value: count() }).from(listRecords).where(where),
    db.select({ value: count() }).from(listColumns),
  ]);

  return { rowCount, columnCount };
}
