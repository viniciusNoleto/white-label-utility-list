import 'server-only';

import { asc, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import type { EUserStatus } from '@/src/resources/user/enums/UserStatus';
import { userPublicColumns, type UserPublicRow } from './getUserById';

export function getUsersRepository({ status }: { status?: `${EUserStatus}` } = {}): Promise<UserPublicRow[]> {
  return db
    .select(userPublicColumns)
    .from(users)
    .where(status ? eq(users.status, status) : undefined)
    .orderBy(asc(users.name), asc(users.id));
}
