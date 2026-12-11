import 'server-only';

import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export async function deletePendingUserRepository(userId: number): Promise<boolean> {
  const deleted = await db
    .delete(users)
    .where(and(eq(users.id, userId), eq(users.status, EUserStatus.PENDING)))
    .returning({ id: users.id });

  return deleted.length > 0;
}
