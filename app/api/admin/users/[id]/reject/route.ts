import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { users } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { revokeAllAccessTokensForUser } from '@/libs/auth/accessToken';
import { revokeAllRefreshTokensForUser } from '@/libs/auth/refreshToken';
import { checkAdminCanRemoveAccess } from '@/libs/admin-users';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId, ApiRouteError } from '@/libs/api';

import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user: admin, response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const userId = parseRouteId((await params).id);
    if (!userId) return jsonError(MESSAGES.notFound, 404);

    // Status e revogação de sessões juntos: se a revogação falhar, a conta não fica
    // "rejeitada" com sessões ainda válidas.
    const updated = await db.transaction(async (tx) => {
      const blocked = await checkAdminCanRemoveAccess(tx, admin!.id, userId);
      if (blocked) throw new ApiRouteError(blocked, 409);

      const [row] = await tx
        .update(users)
        .set({ status: EUserStatus.REJECTED, updated_at: new Date() })
        .where(eq(users.id, userId))
        .returning({ id: users.id, name: users.name, email: users.email, role: users.role, status: users.status });

      if (!row) throw new ApiRouteError(MESSAGES.notFound, 404);

      await revokeAllAccessTokensForUser(userId, tx);
      await revokeAllRefreshTokensForUser(userId, tx);

      return row;
    });

    return jsonOk(updated, msg('Usuário rejeitado.', 'Usuario rechazado.', 'User rejected.'));
  } catch (error) {
    if (error instanceof ApiRouteError) return jsonError(error.apiMessage, error.status);

    console.error('[admin/users:reject]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
