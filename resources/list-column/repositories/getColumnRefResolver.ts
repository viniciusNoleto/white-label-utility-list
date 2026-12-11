import 'server-only';

import { db, type DbExecutor } from '@/db/client';
import { listFields, objectFields, type ListFieldType } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import type { ColumnRef } from '@/src/shared/utils/columnTemplate';

export type ColumnRefResolver = (ref: ColumnRef) => ListFieldType | null;

// `field_key`/`sub_path`/`template` são caminhos no jsonb, sem FK possível: a existência é conferida por aqui.
export async function getColumnRefResolverRepository(executor: DbExecutor = db): Promise<ColumnRefResolver> {
  const [fields, subFields] = await Promise.all([
    executor.select({ key: listFields.key, type: listFields.type, object_id: listFields.object_id }).from(listFields),
    executor.select({ object_id: objectFields.object_id, key: objectFields.key, type: objectFields.type }).from(objectFields),
  ]);

  const fieldsByKey = new Map(fields.map(field => [field.key, field]));

  return (ref) => {
    const field = fieldsByKey.get(ref.field_key);
    if (!field) return null;
    if (!ref.sub_path) return field.type;
    if (field.type !== EListFieldType.OBJECT || !field.object_id) return null;

    return subFields.find(sub => sub.object_id === field.object_id && sub.key === ref.sub_path)?.type ?? null;
  };
}
