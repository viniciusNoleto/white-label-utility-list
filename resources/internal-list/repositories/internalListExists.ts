import 'server-only';

import { eq } from 'drizzle-orm';
import { db, type DbExecutor } from '@/db/client';
import { internalLists } from '@/db/schema';

export async function internalListExistsRepository(listId: number, executor: DbExecutor = db): Promise<boolean> {
  const [list] = await executor.select({ id: internalLists.id }).from(internalLists).where(eq(internalLists.id, listId)).limit(1);

  return !!list;
}
