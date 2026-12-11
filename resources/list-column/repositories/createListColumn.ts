import 'server-only';

import { and, eq, max } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns, listFields, objectFields } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import type { ListColumnRow } from './getListColumns';

export type CreateListColumnResult = { ok: true; column: ListColumnRow } | { ok: false; reason: 'invalid_target' };

// `field_key`/`sub_path` são caminhos no jsonb, sem FK possível: a existência é conferida aqui.
export async function createListColumnRepository({ field_key, sub_path, label }: { field_key: string; sub_path: string | null; label: string }): Promise<CreateListColumnResult> {
  const [field] = await db.select().from(listFields).where(eq(listFields.key, field_key)).limit(1);

  if (!field) return { ok: false, reason: 'invalid_target' };

  if (sub_path) {
    if (field.type !== EListFieldType.OBJECT || !field.object_id) return { ok: false, reason: 'invalid_target' };

    const [subField] = await db
      .select({ id: objectFields.id })
      .from(objectFields)
      .where(and(eq(objectFields.object_id, field.object_id), eq(objectFields.key, sub_path)))
      .limit(1);

    if (!subField) return { ok: false, reason: 'invalid_target' };
  }

  const [{ value: maxPosition }] = await db.select({ value: max(listColumns.position) }).from(listColumns);

  const [column] = await db.insert(listColumns).values({
    field_key,
    sub_path,
    label,
    position: (maxPosition ?? -1) + 1,
  }).returning();

  return { ok: true, column };
}
