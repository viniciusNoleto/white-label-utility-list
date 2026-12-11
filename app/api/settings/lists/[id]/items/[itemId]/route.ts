import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { DUPLICATED_ITEM_LABEL, NOTHING_TO_UPDATE } from '@/libs/settings';
import { EInternalListItemColor } from '@/src/resources/internal-list/enums/InternalListItemColor';
import { updateInternalListItemRepository } from '@/src/resources/internal-list/repositories/updateInternalListItem';
import { deleteInternalListItemRepository } from '@/src/resources/internal-list/repositories/deleteInternalListItem';

const ITEM_COLORS: readonly string[] = Object.values(EInternalListItemColor);

type ItemParams = { params: Promise<{ id: string; itemId: string }> };

async function parseItemParams(params: ItemParams['params']) {
  const { id, itemId } = await params;
  const listId = parseRouteId(id);
  const parsedItemId = parseRouteId(itemId);

  return listId && parsedItemId ? { listId, itemId: parsedItemId } : null;
}

export async function PUT(request: Request, { params }: ItemParams) {
  const retryAfter = await isRateLimited(request, { scope: 'PUT /api/settings/lists/[id]/items/[itemId]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const ids = await parseItemParams(params);
    if (!ids) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const patch: { label?: string; position?: number; color?: string | null } = {};

    if (body?.label !== undefined) {
      const label = String(body.label).trim();
      if (!label || label.length > 255) return jsonError(MESSAGES.invalidPayload, 422);
      patch.label = label;
    }
    if (body?.position !== undefined) {
      const position = Number(body.position);
      if (!Number.isInteger(position) || position < 0) return jsonError(MESSAGES.invalidPayload, 422);
      patch.position = position;
    }
    if (body?.color !== undefined) {
      const color = body.color ? String(body.color) : null;
      if (color !== null && !ITEM_COLORS.includes(color)) return jsonError(MESSAGES.invalidPayload, 422);
      patch.color = color;
    }

    if (Object.keys(patch).length === 0) return jsonError(NOTHING_TO_UPDATE, 422);

    const result = await updateInternalListItemRepository({ ...ids, patch });

    if (!result.ok) return result.reason === 'duplicated_label' ? jsonError(DUPLICATED_ITEM_LABEL, 409) : jsonError(MESSAGES.notFound, 404);

    return jsonOk(result.item, msg('Item atualizado com sucesso.', 'Elemento actualizado con éxito.', 'Item updated successfully.'));
  } catch (error) {
    console.error('[settings/lists/items:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: ItemParams) {
  const retryAfter = await isRateLimited(request, { scope: 'DELETE /api/settings/lists/[id]/items/[itemId]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const ids = await parseItemParams(params);
    if (!ids) return jsonError(MESSAGES.notFound, 404);

    if (!await deleteInternalListItemRepository(ids)) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Item removido com sucesso.', 'Elemento eliminado con éxito.', 'Item removed successfully.'));
  } catch (error) {
    console.error('[settings/lists/items:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
