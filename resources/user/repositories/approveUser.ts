import 'server-only';

import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';
import { userPublicColumns, type UserPublicRow } from './getUserById';

export async function approveUserRepository(userId: number): Promise<UserPublicRow | null> {
  const [updated] = await db
    .update(users)
    .set({ status: EUserStatus.APPROVED, updated_at: new Date() })
    .where(and(eq(users.id, userId), eq(users.status, EUserStatus.PENDING)))
    .returning(userPublicColumns);

  return updated ?? null;
}
