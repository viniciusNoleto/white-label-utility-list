import 'server-only';

import { requireApiUser } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { validateListRecordValues } from '@/libs/list-records-validation';
import { getListRecordValuesRepository } from '@/src/resources/list-record/repositories/getListRecordValues';
import { updateListRecordRepository } from '@/src/resources/list-record/repositories/updateListRecord';
import { deleteListRecordRepository } from '@/src/resources/list-record/repositories/deleteListRecord';

// Decisão de produto: qualquer usuário aprovado edita/exclui qualquer registro (lista compartilhada da
// equipe); `created_by` fica para auditoria.
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PUT /api/list-records/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const recordId = parseRouteId((await params).id);
    if (!recordId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);

    const existingValues = await getListRecordValuesRepository(recordId);
    if (!existingValues) return jsonError(MESSAGES.notFound, 404);

    const validation = await validateListRecordValues(body?.values, existingValues);
    if (!validation.ok) return jsonError(validation.message, 422);

    const updated = await updateListRecordRepository(recordId, validation.values);
    if (!updated) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(updated, msg('Registro atualizado com sucesso.', 'Registro actualizado con éxito.', 'Record updated successfully.'));
  } catch (error) {
    console.error('[list-records:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'DELETE /api/list-records/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const recordId = parseRouteId((await params).id);
    if (!recordId) return jsonError(MESSAGES.notFound, 404);

    if (!await deleteListRecordRepository(recordId)) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Registro excluído com sucesso.', 'Registro eliminado con éxito.', 'Record deleted successfully.'));
  } catch (error) {
    console.error('[list-records:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
