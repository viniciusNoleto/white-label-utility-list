import 'server-only';

import { and, eq, sql } from 'drizzle-orm';
import { db, type DbExecutor } from '@/db/client';
import { internalListItems } from '@/db/schema';

// Registros guardam o rótulo (não o id) do item: dois rótulos iguais na mesma lista seriam indistinguíveis.
export async function internalListItemLabelExistsRepository(
  { listId, label, ignoreItemId }: { listId: number; label: string; ignoreItemId?: number },
  executor: DbExecutor = db,
): Promise<boolean> {
  const rows = await executor
    .select({ id: internalListItems.id })
    .from(internalListItems)
    .where(and(eq(internalListItems.list_id, listId), sql`lower(${internalListItems.label}) = lower(${label})`));

  return rows.some(row => row.id !== ignoreItemId);
}
