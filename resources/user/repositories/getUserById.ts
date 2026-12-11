import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';

export const userPublicColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  status: users.status,
  privacy_accepted_at: users.privacy_accepted_at,
  created_at: users.created_at,
  updated_at: users.updated_at,
};

export type UserPublicRow = {
  [K in keyof typeof userPublicColumns]: (typeof users.$inferSelect)[K];
};

export async function getUserByIdRepository(userId: number): Promise<UserPublicRow | null> {
  const [user] = await db.select(userPublicColumns).from(users).where(eq(users.id, userId)).limit(1);

  return user ?? null;
}
