import 'server-only';

import { and, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { escapeLikePattern, type ListRecordsFilter } from '@/libs/list-records-filter';
import { listColumns, listRecords } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { getColumnRefResolverRepository } from '@/src/resources/list-column/repositories/getColumnRefResolver';
import { getColumnRefs } from '@/src/shared/utils/columnTemplate';

// Select usa igualdade, não ILIKE: com busca parcial, filtrar "Ativo" traria também "Inativo".
// Coluna composta: `path` escolhe a parte; sem ele, basta qualquer parte casar.
export async function getListRecordsFilterConditionRepository(filters: ListRecordsFilter[]): Promise<SQL | undefined> {
  if (filters.length === 0) return undefined;

  const columnRows = await db.select().from(listColumns).where(inArray(listColumns.id, filters.map(filter => filter.column_id)));
  if (columnRows.length === 0) return undefined;

  const resolveRef = await getColumnRefResolverRepository();
  const columnsById = new Map(columnRows.map(column => [column.id, column]));

  const conditions: SQL[] = [];

  for (const filter of filters) {
    const column = columnsById.get(filter.column_id);
    if (!column) continue;

    const refs = getColumnRefs(column).filter(ref => !filter.path || ref.path === filter.path);

    const refConditions = refs.map((ref) => {
      const target = ref.sub_path
        ? sql`(${listRecords.values} -> ${ref.field_key} ->> ${ref.sub_path})`
        : sql`(${listRecords.values} ->> ${ref.field_key})`;

      return resolveRef(ref) === EListFieldType.SELECT
        ? sql`lower(${target}) = lower(${filter.value})`
        : sql`${target} ILIKE ${`%${escapeLikePattern(filter.value)}%`}`;
    });

    const condition = refConditions.length > 1 ? or(...refConditions) : refConditions[0];
    if (condition) conditions.push(condition);
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}
