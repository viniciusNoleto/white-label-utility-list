import 'server-only';

import { eq } from 'drizzle-orm';
import { internalListItems } from '@/db/schema';
import { applyPositionChanges } from '@/db/positions';
import type { PositionChange } from '@/libs/settings';

export function reorderInternalListItemsRepository(listId: number, changes: PositionChange[]): Promise<boolean> {
  return applyPositionChanges(internalListItems, changes, eq(internalListItems.list_id, listId));
}
