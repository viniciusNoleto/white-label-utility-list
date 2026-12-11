import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns } from '@/db/schema';

export async function deleteListColumnRepository(columnId: number): Promise<boolean> {
  const deleted = await db.delete(listColumns).where(eq(listColumns.id, columnId)).returning({ id: listColumns.id });

  return deleted.length > 0;
}
