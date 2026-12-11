import 'server-only';

import { eq, max } from 'drizzle-orm';
import { abortReason, db, TransactionAbort } from '@/db/client';
import { internalListItems } from '@/db/schema';
import { internalListExistsRepository } from './internalListExists';
import { internalListItemLabelExistsRepository } from './internalListItemLabelExists';
import type { InternalListItemRow } from './getInternalLists';

export type CreateInternalListItemResult =
  | { ok: true; item: InternalListItemRow }
  | { ok: false; reason: 'not_found' | 'duplicated_label' };

export async function createInternalListItemRepository({ listId, label, color }: { listId: number; label: string; color: string | null }): Promise<CreateInternalListItemResult> {
  try {
    const item = await db.transaction(async (tx) => {
      if (!await internalListExistsRepository(listId, tx)) throw new TransactionAbort('not_found');

      if (await internalListItemLabelExistsRepository({ listId, label }, tx)) throw new TransactionAbort('duplicated_label');

      const [{ value: maxPosition }] = await tx
        .select({ value: max(internalListItems.position) })
        .from(internalListItems)
        .where(eq(internalListItems.list_id, listId));

      const [created] = await tx.insert(internalListItems).values({
        list_id: listId,
        label,
        color,
        position: (maxPosition ?? -1) + 1,
      }).returning();

      return created;
    });

    return { ok: true, item };
  } catch (error) {
    const reason = abortReason<'not_found' | 'duplicated_label'>(error);

    if (reason) return { ok: false, reason };

    throw error;
  }
}
