import 'server-only';

import { and, count, inArray, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { listRecords } from '@/db/schema';
import type { ListRecordsSummaryQuery } from '@/libs/list-records-summary';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { getColumnRefResolverRepository } from '@/src/resources/list-column/repositories/getColumnRefResolver';
import type { ColumnRef } from '@/src/shared/utils/columnTemplate';

export type ListRecordsSummaryGroupRow = {
  values: string[];
  count: number;
};

export type GetListRecordsSummaryResult =
  | { ok: true; summary: { total: number; groups: ListRecordsSummaryGroupRow[] } }
  | { ok: false; reason: 'invalid_path' };

function toRef(path: string): ColumnRef {
  const [field_key, sub_path] = path.split('.');
  return { path, field_key, sub_path: sub_path ?? null };
}

function valueExpression(ref: ColumnRef): SQL {
  return ref.sub_path
    ? sql`coalesce(${listRecords.values} -> ${ref.field_key} ->> ${ref.sub_path}, '')`
    : sql`coalesce(${listRecords.values} ->> ${ref.field_key}, '')`;
}

// Só campos select agrupam: texto livre geraria um grupo por registro.
export async function getListRecordsSummaryRepository({ groupBy, filters }: ListRecordsSummaryQuery): Promise<GetListRecordsSummaryResult> {
  const resolveRef = await getColumnRefResolverRepository();

  const groupRefs = groupBy.map(toRef);
  const filterRefs = filters.map(filter => ({ ref: toRef(filter.path), values: filter.values }));

  if ([...groupRefs, ...filterRefs.map(filter => filter.ref)].some(ref => resolveRef(ref) !== EListFieldType.SELECT)) {
    return { ok: false, reason: 'invalid_path' };
  }

  const conditions = filterRefs.map(({ ref, values }) => inArray(valueExpression(ref), values));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const keys = groupRefs.length > 0
    ? sql<string[]>`array[${sql.join(groupRefs.map(valueExpression), sql`, `)}]::text[]`
    : sql<string[]>`array[]::text[]`;

  // Agrupa pela posição: as expressões repetidas no GROUP BY ganhariam parâmetros novos ($n) e o Postgres não as reconheceria como iguais.
  const groups = await db
    .select({ values: keys, count: count() })
    .from(listRecords)
    .where(where)
    .groupBy(sql`1`)
    .orderBy(sql`2 desc`, sql`1`);

  const total = groups.reduce((sum, group) => sum + group.count, 0);

  return { ok: true, summary: { total, groups: groupRefs.length > 0 ? groups : [] } };
}
