import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { NOTHING_TO_UPDATE } from '@/libs/settings';
import { updateListColumnRepository } from '@/src/resources/list-column/repositories/updateListColumn';
import { deleteListColumnRepository } from '@/src/resources/list-column/repositories/deleteListColumn';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PUT /api/settings/columns/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const columnId = parseRouteId((await params).id);
    if (!columnId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const patch: { label?: string; position?: number } = {};

    if (body?.label !== undefined) {
      const label = String(body.label).trim();
      if (!label || label.length > 150) return jsonError(MESSAGES.invalidPayload, 422);
      patch.label = label;
    }
    if (body?.position !== undefined) {
      const position = Number(body.position);
      if (!Number.isInteger(position) || position < 0) return jsonError(MESSAGES.invalidPayload, 422);
      patch.position = position;
    }

    if (Object.keys(patch).length === 0) return jsonError(NOTHING_TO_UPDATE, 422);

    const updated = await updateListColumnRepository(columnId, patch);
    if (!updated) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(updated, msg('Coluna atualizada com sucesso.', 'Columna actualizada con éxito.', 'Column updated successfully.'));
  } catch (error) {
    console.error('[settings/columns:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'DELETE /api/settings/columns/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const columnId = parseRouteId((await params).id);
    if (!columnId) return jsonError(MESSAGES.notFound, 404);

    if (!await deleteListColumnRepository(columnId)) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Coluna excluída com sucesso.', 'Columna eliminada con éxito.', 'Column deleted successfully.'));
  } catch (error) {
    console.error('[settings/columns:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
