import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { NOTHING_TO_UPDATE } from '@/libs/settings';
import { EInternalListDisplayStyle } from '@/src/resources/internal-list/enums/InternalListDisplayStyle';
import { updateInternalListRepository } from '@/src/resources/internal-list/repositories/updateInternalList';
import { deleteInternalListRepository } from '@/src/resources/internal-list/repositories/deleteInternalList';

const LIST_IN_USE = msg(
  'Esta lista está em uso por um campo (ou por uma parte de objeto) e não pode ser excluída.',
  'Esta lista está en uso por un campo (o por una parte de objeto) y no puede eliminarse.',
  'This list is in use by a field (or by an object part) and cannot be deleted.',
);

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PUT /api/settings/lists/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const patch: Parameters<typeof updateInternalListRepository>[1] = {};

    if (body?.name !== undefined) {
      const name = String(body.name).trim();
      if (!name || name.length > 150) return jsonError(MESSAGES.invalidPayload, 422);
      patch.name = name;
    }
    if (body?.display_style !== undefined) {
      patch.display_style = body.display_style === EInternalListDisplayStyle.BADGE ? EInternalListDisplayStyle.BADGE : EInternalListDisplayStyle.TEXT;
    }

    if (Object.keys(patch).length === 0) return jsonError(NOTHING_TO_UPDATE, 422);

    const updated = await updateInternalListRepository(listId, patch);
    if (!updated) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(updated, msg('Lista atualizada com sucesso.', 'Lista actualizada con éxito.', 'List updated successfully.'));
  } catch (error) {
    console.error('[settings/lists:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'DELETE /api/settings/lists/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    const result = await deleteInternalListRepository(listId);

    if (!result.ok) return result.reason === 'in_use' ? jsonError(LIST_IN_USE, 409) : jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Lista excluída com sucesso.', 'Lista eliminada con éxito.', 'List deleted successfully.'));
  } catch (error) {
    console.error('[settings/lists:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
