import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { parsePositionChanges } from '@/libs/settings';
import { reorderInternalListItemsRepository } from '@/src/resources/internal-list/repositories/reorderInternalListItems';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PATCH /api/settings/lists/[id]/items/reorder' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    const changes = parsePositionChanges(await request.json().catch(() => null));
    if (!changes) return jsonError(MESSAGES.invalidPayload, 422);

    if (!await reorderInternalListItemsRepository(listId, changes)) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/lists/items/reorder]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
