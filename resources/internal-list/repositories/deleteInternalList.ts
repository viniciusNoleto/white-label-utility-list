import 'server-only';

import { eq } from 'drizzle-orm';
import { abortReason, db, TransactionAbort } from '@/db/client';
import { internalLists, listFields, objectFields } from '@/db/schema';

export type DeleteInternalListResult = { ok: true } | { ok: false; reason: 'not_found' | 'in_use' };

export async function deleteInternalListRepository(listId: number): Promise<DeleteInternalListResult> {
  try {
    await db.transaction(async (tx) => {
      const [[usedByField], [usedByObjectField]] = await Promise.all([
        tx.select({ id: listFields.id }).from(listFields).where(eq(listFields.internal_list_id, listId)).limit(1),
        tx.select({ id: objectFields.id }).from(objectFields).where(eq(objectFields.internal_list_id, listId)).limit(1),
      ]);

      if (usedByField || usedByObjectField) throw new TransactionAbort('in_use');

      const [deleted] = await tx.delete(internalLists).where(eq(internalLists.id, listId)).returning({ id: internalLists.id });

      if (!deleted) throw new TransactionAbort('not_found');
    });

    return { ok: true };
  } catch (error) {
    const reason = abortReason<'not_found' | 'in_use'>(error);

    if (reason) return { ok: false, reason };

    throw error;
  }
}
