import { eq } from 'drizzle-orm';
import { internalListItems } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, MESSAGES, parseRouteId } from '@/libs/api';
import { applyPositionChanges, parsePositionChanges, RowsNotFoundError } from '@/libs/settings';

/** Reordena os itens de uma lista em lote, numa transação. Itens de outra lista são recusados (404). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    const changes = parsePositionChanges(await request.json().catch(() => null));
    if (!changes) return jsonError(MESSAGES.invalidPayload, 422);

    await applyPositionChanges(internalListItems, changes, eq(internalListItems.list_id, listId));

    return jsonOk(null, MESSAGES.operationOk);
  } catch (error) {
    if (error instanceof RowsNotFoundError) return jsonError(MESSAGES.notFound, 404);

    console.error('[settings/lists/items/reorder]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
