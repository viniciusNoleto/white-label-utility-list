import 'server-only';

import { asc } from 'drizzle-orm';
import { db } from '@/db/client';
import { internalListItems, internalLists } from '@/db/schema';

export type InternalListRow = typeof internalLists.$inferSelect;
export type InternalListItemRow = typeof internalListItems.$inferSelect;

export async function getInternalListsRepository(): Promise<(InternalListRow & { items: InternalListItemRow[] })[]> {
  const [lists, items] = await Promise.all([
    db.select().from(internalLists).orderBy(asc(internalLists.name)),
    db.select().from(internalListItems).orderBy(asc(internalListItems.position)),
  ]);

  return lists.map(list => ({
    ...list,
    items: items.filter(item => item.list_id === list.id),
  }));
}
