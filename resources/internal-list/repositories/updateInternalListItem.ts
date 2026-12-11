import 'server-only';

import { and, eq } from 'drizzle-orm';
import { abortReason, db, TransactionAbort } from '@/db/client';
import { internalListItems } from '@/db/schema';
import { renameSelectValueInRecordsRepository } from '@/src/resources/list-record/repositories/renameSelectValueInRecords';
import { internalListItemLabelExistsRepository } from './internalListItemLabelExists';
import type { InternalListItemRow } from './getInternalLists';

export type UpdateInternalListItemResult =
  | { ok: true; item: InternalListItemRow }
  | { ok: false; reason: 'not_found' | 'duplicated_label' };

export async function updateInternalListItemRepository(
  { listId, itemId, patch }: { listId: number; itemId: number; patch: Partial<Pick<InternalListItemRow, 'label' | 'position' | 'color'>> },
): Promise<UpdateInternalListItemResult> {
  try {
    const item = await db.transaction(async (tx) => {
      const itemScope = and(eq(internalListItems.id, itemId), eq(internalListItems.list_id, listId));
      const [current] = await tx.select().from(internalListItems).where(itemScope).limit(1);

      if (!current) throw new TransactionAbort('not_found');

      if (patch.label !== undefined && patch.label !== current.label) {
        if (await internalListItemLabelExistsRepository({ listId, label: patch.label, ignoreItemId: itemId }, tx)) {
          throw new TransactionAbort('duplicated_label');
        }

        await renameSelectValueInRecordsRepository({ listId, oldLabel: current.label, newLabel: patch.label }, tx);
      }

      const [updated] = await tx.update(internalListItems).set(patch).where(itemScope).returning();

      return updated;
    });

    return { ok: true, item };
  } catch (error) {
    const reason = abortReason<'not_found' | 'duplicated_label'>(error);

    if (reason) return { ok: false, reason };

    throw error;
  }
}
