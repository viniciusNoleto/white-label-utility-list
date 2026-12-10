import 'server-only';

import { and, count, eq } from 'drizzle-orm';
import type { DbExecutor } from '@/libs/db';
import { users } from '@/db/schema';
import { msg } from '@/libs/api';
import type { ApiMessage } from '@/shared/types/api';
import { EUserRole } from '@/src/resources/user/enums/UserRole';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

const CANNOT_TARGET_SELF = msg(
  'Você não pode rejeitar nem excluir a sua própria conta.',
  'No puedes rechazar ni eliminar tu propia cuenta.',
  'You cannot reject or delete your own account.',
);

const LAST_ADMIN = msg(
  'Esta é a última conta de administrador aprovada. O sistema ficaria sem ninguém para aprovar acessos.',
  'Esta es la última cuenta de administrador aprobada. El sistema quedaría sin nadie que apruebe accesos.',
  'This is the last approved administrator account. Nobody would be left to approve access.',
);

/**
 * Antes, o admin via "Rejeitar" na própria linha e a rota aceitava: ele se trancava
 * fora do sistema — e, sendo o único admin (o seed cria só um), ninguém mais
 * conseguiria aprovar contas. Vale para rejeitar e para excluir.
 */
export async function checkAdminCanRemoveAccess(executor: DbExecutor, actorId: number, targetId: number): Promise<ApiMessage | null> {
  if (actorId === targetId) return CANNOT_TARGET_SELF;

  const [target] = await executor.select({ role: users.role, status: users.status }).from(users).where(eq(users.id, targetId)).limit(1);
  if (!target || target.role !== EUserRole.ADMIN || target.status !== EUserStatus.APPROVED) return null;

  const [{ value: approvedAdmins }] = await executor
    .select({ value: count() })
    .from(users)
    .where(and(eq(users.role, EUserRole.ADMIN), eq(users.status, EUserStatus.APPROVED)));

  return approvedAdmins <= 1 ? LAST_ADMIN : null;
}
