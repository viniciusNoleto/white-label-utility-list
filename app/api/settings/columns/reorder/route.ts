import { listColumns } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, MESSAGES } from '@/libs/api';
import { applyPositionChanges, parsePositionChanges, RowsNotFoundError } from '@/libs/settings';

/** Reordena colunas em lote, numa transação: `{ changes: [{ id, position }] }`. */
export async function PATCH(request: Request) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const changes = parsePositionChanges(await request.json().catch(() => null));
    if (!changes) return jsonError(MESSAGES.invalidPayload, 422);

    await applyPositionChanges(listColumns, changes);

    return jsonOk(null, MESSAGES.operationOk);
  } catch (error) {
    if (error instanceof RowsNotFoundError) return jsonError(MESSAGES.notFound, 404);

    console.error('[settings/columns/reorder]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
