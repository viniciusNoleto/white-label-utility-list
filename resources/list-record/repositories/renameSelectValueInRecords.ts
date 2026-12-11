import 'server-only';

import { and, eq, sql } from 'drizzle-orm';
import { db, type DbExecutor } from '@/db/client';
import { listFields, listRecords, objectFields } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export async function renameSelectValueInRecordsRepository(
  { listId, oldLabel, newLabel }: { listId: number; oldLabel: string; newLabel: string },
  executor: DbExecutor = db,
) {
  if (oldLabel === newLabel) return;

  const [fields, subFields] = await Promise.all([
    executor.select({ key: listFields.key, type: listFields.type, internal_list_id: listFields.internal_list_id, object_id: listFields.object_id }).from(listFields),
    executor.select({ object_id: objectFields.object_id, key: objectFields.key }).from(objectFields).where(eq(objectFields.internal_list_id, listId)),
  ]);

  const paths: string[][] = [
    ...fields.filter(field => field.type === EListFieldType.SELECT && field.internal_list_id === listId).map(field => [field.key]),
    ...fields
      .filter(field => field.type === EListFieldType.OBJECT)
      .flatMap(field => subFields.filter(sub => sub.object_id === field.object_id).map(sub => [field.key, sub.key])),
  ];

  await executor
    .update(listFields)
    .set({ default_value: newLabel })
    .where(and(eq(listFields.type, EListFieldType.SELECT), eq(listFields.internal_list_id, listId), sql`${listFields.default_value} #>> '{}' = ${oldLabel}`));

  for (const path of paths) {
    const pgPath = `{${path.join(',')}}`;

    await executor
      .update(listRecords)
      .set({ values: sql`jsonb_set(${listRecords.values}, ${pgPath}::text[], to_jsonb(${newLabel}::text))`, updated_at: new Date() })
      .where(sql`${listRecords.values} #>> ${pgPath}::text[] = ${oldLabel}`);
  }
}
