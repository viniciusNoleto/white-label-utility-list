import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { listRecords } from '@/db/schema';
import type { ListRecordRow } from './getListRecords';

export async function updateListRecordRepository(recordId: number, values: Record<string, unknown>): Promise<ListRecordRow | null> {
  const [updated] = await db
    .update(listRecords)
    .set({ values, updated_at: new Date() })
    .where(eq(listRecords.id, recordId))
    .returning();

  return updated ?? null;
}
