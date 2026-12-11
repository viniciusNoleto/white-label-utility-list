import 'server-only';

import { db } from '@/db/client';
import { listRecords } from '@/db/schema';
import type { ListRecordRow } from './getListRecords';

export async function createListRecordRepository({ values, createdBy }: { values: Record<string, unknown>; createdBy: number }): Promise<ListRecordRow> {
  const [created] = await db.insert(listRecords).values({ values, created_by: createdBy }).returning();

  return created;
}
