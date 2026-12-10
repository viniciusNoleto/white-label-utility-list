import 'server-only';

import { and, inArray, sql, type SQL } from 'drizzle-orm';
import { db } from '@/libs/db';
import { listColumns, listFields, listRecords, objectFields } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export type ListRecordsFilter = {
  column_id: number;
  value: string;
};

/** Mais filtros que colunas não faz sentido; o teto evita uma query gigante montada pela URL. */
const MAX_FILTERS = 20;
const MAX_FILTER_VALUE_LENGTH = 200;

export function parseListRecordsFilters(searchParams: URLSearchParams): ListRecordsFilter[] {
  try {
    const parsed = JSON.parse(searchParams.get('filters') ?? '[]');

    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(filter => ({ column_id: Number(filter?.column_id), value: filter?.value }))
      .filter((filter): filter is ListRecordsFilter =>
        Number.isInteger(filter.column_id)
        && filter.column_id > 0
        && typeof filter.value === 'string'
        && filter.value.trim() !== '')
      .slice(0, MAX_FILTERS)
      .map(filter => ({ column_id: filter.column_id, value: filter.value.trim().slice(0, MAX_FILTER_VALUE_LENGTH) }));
  } catch {
    return [];
  }
}

/**
 * Escapa os curingas do LIKE. Sem isso, digitar `%` ou `_` no filtro virava
 * curinga ("_" casa com qualquer caractere) em vez de texto literal.
 */
export function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, char => `\\${char}`);
}

/**
 * Monta o WHERE dos filtros por coluna.
 *
 * - Texto, número e data: busca parcial (`ILIKE %valor%`, com curingas escapados).
 * - Select: igualdade case-insensitive. Com busca parcial, filtrar "Ativo"
 *   trazia também "Inativo" — o valor de um select é uma opção fechada, não texto livre.
 *
 * `field_key`/`sub_path` vêm do banco (pela coluna), nunca do input, e entram como
 * parâmetros de bind — não há interpolação de SQL.
 */
export async function buildListRecordsFilterCondition(filters: ListRecordsFilter[]) {
  if (filters.length === 0) return undefined;

  const columnRows = await db.select().from(listColumns).where(inArray(listColumns.id, filters.map(filter => filter.column_id)));
  if (columnRows.length === 0) return undefined;

  const [fieldRows, objectFieldRows] = await Promise.all([
    db.select({ key: listFields.key, type: listFields.type, object_id: listFields.object_id }).from(listFields),
    db.select({ object_id: objectFields.object_id, key: objectFields.key, type: objectFields.type }).from(objectFields),
  ]);

  const columnsById = new Map(columnRows.map(column => [column.id, column]));
  const fieldsByKey = new Map(fieldRows.map(field => [field.key, field]));

  function columnType(column: { field_key: string; sub_path: string | null }) {
    const field = fieldsByKey.get(column.field_key);
    if (!field) return null;
    if (!column.sub_path) return field.type;

    return objectFieldRows.find(sub => sub.object_id === field.object_id && sub.key === column.sub_path)?.type ?? null;
  }

  const conditions: SQL[] = [];

  for (const filter of filters) {
    const column = columnsById.get(filter.column_id);
    if (!column) continue;

    const target = column.sub_path
      ? sql`(${listRecords.values} -> ${column.field_key} ->> ${column.sub_path})`
      : sql`(${listRecords.values} ->> ${column.field_key})`;

    conditions.push(columnType(column) === EListFieldType.SELECT
      ? sql`lower(${target}) = lower(${filter.value})`
      : sql`${target} ILIKE ${`%${escapeLikePattern(filter.value)}%`}`);
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}
