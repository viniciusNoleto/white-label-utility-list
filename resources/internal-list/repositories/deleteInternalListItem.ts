import 'server-only';

import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { internalListItems } from '@/db/schema';

export async function deleteInternalListItemRepository({ listId, itemId }: { listId: number; itemId: number }): Promise<boolean> {
  const deleted = await db
    .delete(internalListItems)
    .where(and(eq(internalListItems.id, itemId), eq(internalListItems.list_id, listId)))
    .returning({ id: internalListItems.id });

  return deleted.length > 0;
}
