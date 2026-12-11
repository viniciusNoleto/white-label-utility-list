import 'server-only';

import { count, desc } from 'drizzle-orm';
import { db } from '@/db/client';
import { listRecords } from '@/db/schema';
import type { ListRecordsFilter } from '@/libs/list-records-filter';
import { getListRecordsFilterConditionRepository } from './getListRecordsFilterCondition';

export type ListRecordRow = typeof listRecords.$inferSelect;

export async function getListRecordsRepository({ filters, page, perPage }: { filters: ListRecordsFilter[]; page: number; perPage: number }) {
  const where = await getListRecordsFilterConditionRepository(filters);

  const [[{ value: total }], items] = await Promise.all([
    db.select({ value: count() }).from(listRecords).where(where),
    db
      .select()
      .from(listRecords)
      .where(where)
      .orderBy(desc(listRecords.created_at), desc(listRecords.id))
      .limit(perPage)
      .offset((page - 1) * perPage),
  ]);

  return {
    items,
    meta: {
      page,
      per_page: perPage,
      total,
      last_page: Math.max(1, Math.ceil(total / perPage)),
    },
  };
}
