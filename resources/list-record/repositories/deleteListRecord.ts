import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { listRecords } from '@/db/schema';

export async function deleteListRecordRepository(recordId: number): Promise<boolean> {
  const deleted = await db.delete(listRecords).where(eq(listRecords.id, recordId)).returning({ id: listRecords.id });

  return deleted.length > 0;
}
