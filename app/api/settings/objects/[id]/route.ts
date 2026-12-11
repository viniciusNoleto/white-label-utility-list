import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { deleteObjectRepository } from '@/src/resources/object/repositories/deleteObject';

const OBJECT_IN_USE = msg('Este objeto está em uso por um campo e não pode ser excluído.', 'Este objeto está en uso por un campo y no puede eliminarse.', 'This object is in use by a field and cannot be deleted.');

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'DELETE /api/settings/objects/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const objectId = parseRouteId((await params).id);
    if (!objectId) return jsonError(MESSAGES.notFound, 404);

    const result = await deleteObjectRepository(objectId);

    if (!result.ok) return result.reason === 'in_use' ? jsonError(OBJECT_IN_USE, 409) : jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Objeto excluído com sucesso.', 'Objeto eliminado con éxito.', 'Object deleted successfully.'));
  } catch (error) {
    console.error('[settings/objects:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
