import 'server-only';

import { db } from '@/db/client';
import { users } from '@/db/schema';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export async function createAdminUserRepository({ name, email, passwordHash }: { name: string; email: string; passwordHash: string }) {
  await db.insert(users).values({
    name,
    email,
    password_hash: passwordHash,
    role: EUserRole.ADMIN,
    status: EUserStatus.APPROVED,
  });
}
