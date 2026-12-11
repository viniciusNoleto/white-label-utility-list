import 'server-only';

import { eq } from 'drizzle-orm';
import { db, isUniqueViolation } from '@/db/client';
import { users } from '@/db/schema';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export async function createUserRepository({ name, email, passwordHash }: { name: string; email: string; passwordHash: string }) {
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);

  if (existing) return null;

  try {
    const [created] = await db.insert(users).values({
      name,
      email,
      password_hash: passwordHash,
      role: EUserRole.USER,
      status: EUserStatus.PENDING,
      privacy_accepted_at: new Date(),
    }).returning({ id: users.id });

    return created;
  } catch (error) {
    if (isUniqueViolation(error)) return null;
    throw error;
  }
}
