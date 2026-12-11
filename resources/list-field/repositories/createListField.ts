import 'server-only';

import { eq, max } from 'drizzle-orm';
import { db, isUniqueViolation } from '@/db/client';
import { listFields } from '@/db/schema';
import { checkFieldReferencesRepository, type FieldReferenceError } from './checkFieldReferences';
import type { ListFieldRow } from './getListFields';

export type CreateListFieldResult = { ok: true; field: ListFieldRow } | { ok: false; reason: 'key_taken' | FieldReferenceError };

export async function createListFieldRepository(
  values: Pick<ListFieldRow, 'key' | 'label' | 'type' | 'required' | 'mask' | 'default_value' | 'internal_list_id' | 'object_id'>,
): Promise<CreateListFieldResult> {
  const referenceError = await checkFieldReferencesRepository({
    type: values.type,
    internalListId: values.internal_list_id,
    objectId: values.object_id,
    defaultValue: values.default_value,
  });
  if (referenceError) return { ok: false, reason: referenceError };

  const [existing] = await db.select({ id: listFields.id }).from(listFields).where(eq(listFields.key, values.key)).limit(1);
  if (existing) return { ok: false, reason: 'key_taken' };

  try {
    const [{ value: maxPosition }] = await db.select({ value: max(listFields.position) }).from(listFields);

    const [field] = await db.insert(listFields).values({ ...values, position: (maxPosition ?? -1) + 1 }).returning();

    return { ok: true, field };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: 'key_taken' };
    throw error;
  }
}
