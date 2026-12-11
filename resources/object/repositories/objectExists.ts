import 'server-only';

import { eq } from 'drizzle-orm';
import { db, type DbExecutor } from '@/db/client';
import { objects } from '@/db/schema';

export async function objectExistsRepository(objectId: number, executor: DbExecutor = db): Promise<boolean> {
  const [object] = await executor.select({ id: objects.id }).from(objects).where(eq(objects.id, objectId)).limit(1);

  return !!object;
}
