import 'server-only';

import { eq } from 'drizzle-orm';
import { abortReason, db, TransactionAbort } from '@/db/client';
import { listFields, objects } from '@/db/schema';

export type DeleteObjectResult = { ok: true } | { ok: false; reason: 'not_found' | 'in_use' };

export async function deleteObjectRepository(objectId: number): Promise<DeleteObjectResult> {
  try {
    await db.transaction(async (tx) => {
      const [usedByField] = await tx.select({ id: listFields.id }).from(listFields).where(eq(listFields.object_id, objectId)).limit(1);

      if (usedByField) throw new TransactionAbort('in_use');

      const [deleted] = await tx.delete(objects).where(eq(objects.id, objectId)).returning({ id: objects.id });

      if (!deleted) throw new TransactionAbort('not_found');
    });

    return { ok: true };
  } catch (error) {
    const reason = abortReason<'not_found' | 'in_use'>(error);

    if (reason) return { ok: false, reason };

    throw error;
  }
}
