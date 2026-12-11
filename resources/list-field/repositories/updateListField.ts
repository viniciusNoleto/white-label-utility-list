import 'server-only';

import { eq } from 'drizzle-orm';
import { abortReason, db, TransactionAbort } from '@/db/client';
import { listFields } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { deleteOrphanColumnsRepository } from '@/src/resources/list-column/repositories/deleteOrphanColumns';
import { checkFieldReferencesRepository, type FieldReferenceError } from './checkFieldReferences';
import type { ListFieldRow } from './getListFields';

export type UpdateListFieldPatch = Partial<Pick<ListFieldRow, 'label' | 'required' | 'type' | 'mask' | 'default_value' | 'internal_list_id' | 'object_id' | 'position'>>;

export type UpdateListFieldResult = { ok: true; field: ListFieldRow } | { ok: false; reason: 'not_found' | FieldReferenceError };

export async function updateListFieldRepository(fieldId: number, patch: UpdateListFieldPatch): Promise<UpdateListFieldResult> {
  try {
    const field = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(listFields).where(eq(listFields.id, fieldId)).limit(1);

      if (!current) throw new TransactionAbort('not_found');

      const changes = { ...patch };
      const next = { ...current, ...changes };

      if (next.type !== EListFieldType.TEXT) changes.mask = null;
      if (next.type !== EListFieldType.SELECT) changes.internal_list_id = null;
      if (next.type !== EListFieldType.OBJECT) changes.object_id = null;

      // O padrão foi validado para o tipo, a máscara e a lista de antes: mudar qualquer um sem reenviá-lo o descarta.
      const defaultBasisChanged = next.type !== current.type || (next.mask ?? null) !== current.mask || next.internal_list_id !== current.internal_list_id;
      if (patch.default_value === undefined && defaultBasisChanged) changes.default_value = null;

      const referenceError = await checkFieldReferencesRepository({
        type: next.type,
        internalListId: next.type === EListFieldType.SELECT ? next.internal_list_id : null,
        objectId: next.type === EListFieldType.OBJECT ? next.object_id : null,
        defaultValue: patch.default_value ?? null,
      }, tx);

      if (referenceError) throw new TransactionAbort(referenceError);

      const [updated] = await tx.update(listFields).set(changes).where(eq(listFields.id, fieldId)).returning();

      if (changes.type !== undefined || changes.object_id !== undefined) await deleteOrphanColumnsRepository(tx);

      return updated;
    });

    return { ok: true, field };
  } catch (error) {
    const reason = abortReason<'not_found' | FieldReferenceError>(error);

    if (reason) return { ok: false, reason };

    throw error;
  }
}
