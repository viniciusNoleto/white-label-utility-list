import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { approveUserRepository } from '@/src/resources/user/repositories/approveUser';

const REQUEST_NOT_FOUND = msg(
  'Solicitação de acesso não encontrada.',
  'Solicitud de acceso no encontrada.',
  'Access request not found.',
);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PATCH /api/admin/users/[id]/approve' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const userId = parseRouteId((await params).id);
    if (!userId) return jsonError(REQUEST_NOT_FOUND, 404);

    const approved = await approveUserRepository(userId);
    if (!approved) return jsonError(REQUEST_NOT_FOUND, 404);

    return jsonOk(approved, msg('Usuário aprovado com sucesso.', 'Usuario aprobado con éxito.', 'User approved successfully.'));
  } catch (error) {
    console.error('[admin/users:approve]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
