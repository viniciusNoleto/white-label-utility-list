import 'server-only';

import { asc, count, desc } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns, listRecords } from '@/db/schema';
import { getColumnRefResolverRepository } from '@/src/resources/list-column/repositories/getColumnRefResolver';
import type { ListRecordsFilter } from '@/libs/list-records-filter';
import { getListRecordsFilterConditionRepository } from './getListRecordsFilterCondition';

export async function getListRecordsExportRepository({ filters, maxRows }: { filters: ListRecordsFilter[]; maxRows: number }) {
  const where = await getListRecordsFilterConditionRepository(filters);

  const [{ value: total }] = await db.select({ value: count() }).from(listRecords).where(where);

  if (total > maxRows) return { ok: false as const, reason: 'too_large' as const };

  const [columns, resolveRef, records] = await Promise.all([
    db.select().from(listColumns).orderBy(asc(listColumns.position)),
    getColumnRefResolverRepository(),
    db
      .select({ values: listRecords.values })
      .from(listRecords)
      .where(where)
      .orderBy(desc(listRecords.created_at), desc(listRecords.id))
      .limit(maxRows),
  ]);

  return { ok: true as const, columns, resolveRef, records };
}
