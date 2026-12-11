import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { listFields } from '@/db/schema';
import { deleteOrphanColumnsRepository } from '@/src/resources/list-column/repositories/deleteOrphanColumns';

// Os valores continuam nos registros (o jsonb não é tocado); só as colunas do campo saem.
export function deleteListFieldRepository(fieldId: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [deleted] = await tx.delete(listFields).where(eq(listFields.id, fieldId)).returning({ id: listFields.id });

    if (!deleted) return false;

    await deleteOrphanColumnsRepository(tx);

    return true;
  });
}
