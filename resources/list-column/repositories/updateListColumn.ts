import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns } from '@/db/schema';
import type { ListColumnRow } from './getListColumns';

export async function updateListColumnRepository(columnId: number, patch: Partial<Pick<ListColumnRow, 'label' | 'position'>>): Promise<ListColumnRow | null> {
  const [updated] = await db.update(listColumns).set(patch).where(eq(listColumns.id, columnId)).returning();

  return updated ?? null;
}
