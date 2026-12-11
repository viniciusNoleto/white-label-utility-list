import 'server-only';

import { and, count, eq } from 'drizzle-orm';
import { abortReason, db, TransactionAbort } from '@/db/client';
import { users } from '@/db/schema';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export type DeleteUserResult = { ok: true } | { ok: false; reason: 'not_found' | 'self' | 'last_admin' };

export async function deleteUserRepository({ actorId, userId }: { actorId: number; userId: number }): Promise<DeleteUserResult> {
  if (actorId === userId) return { ok: false, reason: 'self' };

  try {
    await db.transaction(async (tx) => {
      const [target] = await tx.select({ role: users.role, status: users.status }).from(users).where(eq(users.id, userId)).limit(1);

      if (!target) throw new TransactionAbort('not_found');

      if (target.role === EUserRole.ADMIN && target.status === EUserStatus.APPROVED) {
        const [{ value: approvedAdmins }] = await tx
          .select({ value: count() })
          .from(users)
          .where(and(eq(users.role, EUserRole.ADMIN), eq(users.status, EUserStatus.APPROVED)));

        if (approvedAdmins <= 1) throw new TransactionAbort('last_admin');
      }

      await tx.delete(users).where(eq(users.id, userId));
    });

    return { ok: true };
  } catch (error) {
    const reason = abortReason<'not_found' | 'last_admin'>(error);

    if (reason) return { ok: false, reason };

    throw error;
  }
}
