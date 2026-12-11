import 'server-only';

import { eq } from 'drizzle-orm';
import { db, isUniqueViolation } from '@/db/client';
import { internalLists } from '@/db/schema';
import type { EInternalListDisplayStyle } from '@/src/resources/internal-list/enums/InternalListDisplayStyle';
import type { InternalListItemRow, InternalListRow } from './getInternalLists';

export async function createInternalListRepository(values: { key: string; name: string; display_style: `${EInternalListDisplayStyle}` }): Promise<(InternalListRow & { items: InternalListItemRow[] }) | null> {
  const [existing] = await db.select({ id: internalLists.id }).from(internalLists).where(eq(internalLists.key, values.key)).limit(1);

  if (existing) return null;

  try {
    const [created] = await db.insert(internalLists).values(values).returning();

    return { ...created, items: [] };
  } catch (error) {
    if (isUniqueViolation(error)) return null;
    throw error;
  }
}
