import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { deleteUserRepository } from '@/src/resources/user/repositories/deleteUser';

const CANNOT_DELETE_SELF = msg(
  'Você não pode excluir a sua própria conta.',
  'No puedes eliminar tu propia cuenta.',
  'You cannot delete your own account.',
);

const LAST_ADMIN = msg(
  'Esta é a última conta de administrador aprovada. O sistema ficaria sem ninguém para aprovar acessos.',
  'Esta es la última cuenta de administrador aprobada. El sistema quedaría sin nadie que apruebe accesos.',
  'This is the last approved administrator account. Nobody would be left to approve access.',
);

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'DELETE /api/admin/users/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { user: admin, response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const userId = parseRouteId((await params).id);
    if (!userId) return jsonError(MESSAGES.notFound, 404);

    const result = await deleteUserRepository({ actorId: admin.id, userId });

    if (!result.ok) {
      if (result.reason === 'not_found') return jsonError(MESSAGES.notFound, 404);

      return jsonError(result.reason === 'self' ? CANNOT_DELETE_SELF : LAST_ADMIN, 409);
    }

    return jsonOk(null, msg('Usuário excluído definitivamente.', 'Usuario eliminado definitivamente.', 'User permanently deleted.'));
  } catch (error) {
    console.error('[admin/users:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
