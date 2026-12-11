import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { listRecords } from '@/db/schema';

export async function getListRecordValuesRepository(recordId: number): Promise<Record<string, unknown> | null> {
  const [record] = await db.select({ values: listRecords.values }).from(listRecords).where(eq(listRecords.id, recordId)).limit(1);

  return record ? record.values as Record<string, unknown> : null;
}
