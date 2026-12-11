import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { internalLists } from '@/db/schema';
import type { InternalListRow } from './getInternalLists';

export async function updateInternalListRepository(listId: number, patch: Partial<Pick<InternalListRow, 'name' | 'display_style'>>): Promise<InternalListRow | null> {
  const [updated] = await db.update(internalLists).set(patch).where(eq(internalLists.id, listId)).returning();

  return updated ?? null;
}
