import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { DUPLICATED_ITEM_LABEL } from '@/libs/settings';
import { EInternalListItemColor } from '@/src/resources/internal-list/enums/InternalListItemColor';
import { createInternalListItemRepository } from '@/src/resources/internal-list/repositories/createInternalListItem';

const ITEM_COLORS: readonly string[] = Object.values(EInternalListItemColor);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'POST /api/settings/lists/[id]/items' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const color = typeof body?.color === 'string' && body.color ? body.color : null;

    if (!label || label.length > 255 || (color !== null && !ITEM_COLORS.includes(color))) return jsonError(MESSAGES.invalidPayload, 422);

    const result = await createInternalListItemRepository({ listId, label, color });

    if (!result.ok) return result.reason === 'duplicated_label' ? jsonError(DUPLICATED_ITEM_LABEL, 409) : jsonError(MESSAGES.notFound, 404);

    return jsonOk(result.item, msg('Item adicionado com sucesso.', 'Elemento agregado con éxito.', 'Item added successfully.'), 201);
  } catch (error) {
    console.error('[settings/lists/items:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
