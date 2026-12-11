import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { deletePendingUserRepository } from '@/src/resources/user/repositories/deletePendingUser';

const REQUEST_NOT_FOUND = msg(
  'Solicitação de acesso não encontrada.',
  'Solicitud de acceso no encontrada.',
  'Access request not found.',
);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PATCH /api/admin/users/[id]/reject' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const userId = parseRouteId((await params).id);
    if (!userId) return jsonError(REQUEST_NOT_FOUND, 404);

    const deleted = await deletePendingUserRepository(userId);
    if (!deleted) return jsonError(REQUEST_NOT_FOUND, 404);

    return jsonOk(null, msg('Solicitação rejeitada e apagada.', 'Solicitud rechazada y eliminada.', 'Request rejected and deleted.'));
  } catch (error) {
    console.error('[admin/users:reject]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
