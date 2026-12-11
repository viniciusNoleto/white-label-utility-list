import 'server-only';

import { inArray, isNotNull, notInArray } from 'drizzle-orm';
import { db, type DbExecutor } from '@/db/client';
import { listColumns, listFields, objectFields } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

// `field_key`/`sub_path` não têm FK: excluir campo/subcampo ou mudar o tipo deixaria colunas órfãs.
export async function deleteOrphanColumnsRepository(executor: DbExecutor = db) {
  const [fields, subFields] = await Promise.all([
    executor.select({ key: listFields.key, type: listFields.type, object_id: listFields.object_id }).from(listFields),
    executor.select({ object_id: objectFields.object_id, key: objectFields.key }).from(objectFields),
  ]);

  const fieldKeys = fields.map(field => field.key);

  await executor
    .delete(listColumns)
    .where(fieldKeys.length > 0 ? notInArray(listColumns.field_key, fieldKeys) : undefined);

  const subPathColumns = await executor
    .select({ id: listColumns.id, field_key: listColumns.field_key, sub_path: listColumns.sub_path })
    .from(listColumns)
    .where(isNotNull(listColumns.sub_path));

  const orphanIds = subPathColumns
    .filter((column) => {
      const field = fields.find(f => f.key === column.field_key);
      if (!field || field.type !== EListFieldType.OBJECT) return true;
      return !subFields.some(sub => sub.object_id === field.object_id && sub.key === column.sub_path);
    })
    .map(column => column.id);

  if (orphanIds.length > 0) await executor.delete(listColumns).where(inArray(listColumns.id, orphanIds));
}
