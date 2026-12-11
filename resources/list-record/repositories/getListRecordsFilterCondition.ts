import 'server-only';

import { and, inArray, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { escapeLikePattern, type ListRecordsFilter } from '@/libs/list-records-filter';
import { listColumns, listFields, listRecords, objectFields } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

// Select usa igualdade, não ILIKE: com busca parcial, filtrar "Ativo" traria também "Inativo".
export async function getListRecordsFilterConditionRepository(filters: ListRecordsFilter[]): Promise<SQL | undefined> {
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
