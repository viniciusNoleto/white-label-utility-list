import 'server-only';

import { and, count, inArray, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { listRecords } from '@/db/schema';
import type { ListRecordsSummaryQuery } from '@/libs/list-records-summary';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { ESummaryDateGranularity } from '@/src/resources/list-record/enums/SummaryDateGranularity';
import { getColumnRefResolverRepository } from '@/src/resources/list-column/repositories/getColumnRefResolver';
import type { ColumnRef } from '@/src/shared/utils/columnTemplate';

export type ListRecordsSummaryGroupRow = {
  values: string[];
  count: number;
};

export type GetListRecordsSummaryResult =
  | { ok: true; summary: { total: number; groups: ListRecordsSummaryGroupRow[] } }
  | { ok: false; reason: 'invalid_path' };

type SummaryRef = ColumnRef & { granularity: `${ESummaryDateGranularity}` | null };

const GRANULARITY_LENGTH: Record<`${ESummaryDateGranularity}`, number> = {
  [ESummaryDateGranularity.MONTH]: 'YYYY-MM'.length,
  [ESummaryDateGranularity.YEAR]: 'YYYY'.length,
};

function toRef(path: string): SummaryRef {
  const [fieldPath, granularity] = path.split(':');
  const [field_key, sub_path] = fieldPath.split('.');
  return { path: fieldPath, field_key, sub_path: sub_path ?? null, granularity: (granularity as SummaryRef['granularity']) ?? null };
}

// Datas são gravadas como `YYYY-MM-DD`: o prefixo já é o mês ou o ano.
function valueExpression(ref: SummaryRef): SQL {
  const value = ref.sub_path
    ? sql`coalesce(${listRecords.values} -> ${ref.field_key} ->> ${ref.sub_path}, '')`
    : sql`coalesce(${listRecords.values} ->> ${ref.field_key}, '')`;

  return ref.granularity ? sql`left(${value}, ${sql.raw(String(GRANULARITY_LENGTH[ref.granularity]))})` : value;
}

function isGroupable(ref: SummaryRef, type: string | null) {
  return ref.granularity ? type === EListFieldType.DATE : type === EListFieldType.SELECT;
}

type SummaryRow = Record<string, unknown> & { count: number };

// Só select e data (por mês ou ano) agrupam: texto livre ou o dia exato gerariam um grupo por registro.
export async function getListRecordsSummaryRepository({ groupBy, filters }: ListRecordsSummaryQuery): Promise<GetListRecordsSummaryResult> {
  const groupRefs = groupBy.map(toRef);
  const filterRefs = filters.map(filter => ({ ref: toRef(filter.path), values: filter.values }));

  const conditions = filterRefs.map(({ ref, values }) => inArray(valueExpression(ref), values));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // Os caminhos já passaram pelo regex do parser, então a contagem pode rodar junto com a validação dos tipos.
  const [resolveRef, rows] = await Promise.all([
    getColumnRefResolverRepository(),
    groupRefs.length > 0 ? selectGroups(groupRefs, where) : selectTotal(where),
  ]);

  if ([...groupRefs, ...filterRefs.map(filter => filter.ref)].some(ref => !isGroupable(ref, resolveRef(ref)))) {
    return { ok: false, reason: 'invalid_path' };
  }

  if (groupRefs.length === 0) return { ok: true, summary: { total: rows[0]?.count ?? 0, groups: [] } };

  const groups = rows.map(row => ({ values: groupRefs.map((_, index) => String(row[`g${index}`])), count: row.count }));
  const total = groups.reduce((sum, group) => sum + group.count, 0);

  return { ok: true, summary: { total, groups } };
}

function selectTotal(where: SQL | undefined): Promise<SummaryRow[]> {
  return db.select({ count: count() }).from(listRecords).where(where);
}

// Agrupa e ordena pela posição: as expressões repetidas ganhariam parâmetros novos ($n) e o Postgres não as reconheceria como iguais.
function selectGroups(groupRefs: SummaryRef[], where: SQL | undefined): Promise<SummaryRow[]> {
  const columns = Object.fromEntries(groupRefs.map((ref, index) => [`g${index}`, valueExpression(ref)]));
  const positions = groupRefs.map((_, index) => sql.raw(String(index + 1)));

  return db
    .select({ ...columns, count: count() })
    .from(listRecords)
    .where(where)
    .groupBy(...positions)
    .orderBy(sql.raw(`${groupRefs.length + 1} desc`), ...positions);
}
