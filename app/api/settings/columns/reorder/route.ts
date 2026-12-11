import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { parsePositionChanges } from '@/libs/settings';
import { reorderListColumnsRepository } from '@/src/resources/list-column/repositories/reorderListColumns';

export async function PATCH(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'PATCH /api/settings/columns/reorder' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const changes = parsePositionChanges(await request.json().catch(() => null));
    if (!changes) return jsonError(MESSAGES.invalidPayload, 422);

    if (!await reorderListColumnsRepository(changes)) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/columns/reorder]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
