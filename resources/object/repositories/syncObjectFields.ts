import 'server-only';

import { asc, eq, inArray } from 'drizzle-orm';
import type { DbExecutor } from '@/db/client';
import { objectFields } from '@/db/schema';
import type { ObjectFieldDraft } from '@/libs/settings';
import { checkFieldReferencesRepository, type FieldReferenceError } from '@/src/resources/list-field/repositories/checkFieldReferences';
import { deleteOrphanColumnsRepository } from '@/src/resources/list-column/repositories/deleteOrphanColumns';
import type { ObjectFieldRow } from './getObjects';

export type SyncObjectFieldsError = 'invalid_parts' | FieldReferenceError;

export async function syncObjectFieldsRepository(objectId: number, drafts: ObjectFieldDraft[], tx: DbExecutor): Promise<ObjectFieldRow[] | SyncObjectFieldsError> {
  for (const draft of drafts) {
    const referenceError = await checkFieldReferencesRepository({ type: draft.type, internalListId: draft.internal_list_id, objectId: null }, tx);
    if (referenceError) return referenceError;
  }

  const current = await tx.select({ id: objectFields.id }).from(objectFields).where(eq(objectFields.object_id, objectId));
  const currentIds = new Set(current.map(field => field.id));

  if (drafts.some(draft => draft.id !== null && !currentIds.has(draft.id))) return 'invalid_parts';

  const keptIds = drafts.flatMap(draft => draft.id !== null ? [draft.id] : []);
  const removedIds = [...currentIds].filter(id => !keptIds.includes(id));

  // Remover antes de criar: com UNIQUE(object_id, key), trocar uma parte "nome" por outra "nome" falharia.
  if (removedIds.length > 0) await tx.delete(objectFields).where(inArray(objectFields.id, removedIds));

  for (const [position, draft] of drafts.entries()) {
    const values = { label: draft.label, type: draft.type as never, required: draft.required, full_width: draft.full_width, mask: draft.mask, internal_list_id: draft.internal_list_id, position };

    if (draft.id !== null) {
      // A chave de uma parte existente é imutável: os registros já gravados a usam no jsonb.
      await tx.update(objectFields).set(values).where(eq(objectFields.id, draft.id));
    } else {
      await tx.insert(objectFields).values({ ...values, object_id: objectId, key: draft.key });
    }
  }

  await deleteOrphanColumnsRepository(tx);

  return tx.select().from(objectFields).where(eq(objectFields.object_id, objectId)).orderBy(asc(objectFields.position));
}
