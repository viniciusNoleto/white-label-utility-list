import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { listRecords } from '@/db/schema';
import { requireApiUser } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { validateListRecordValues } from '@/libs/list-records-validation';

/*
 * Autorização: qualquer usuário aprovado edita/exclui qualquer registro. É uma
 * decisão de produto (lista compartilhada da equipe), não uma omissão — o
 * `created_by` fica gravado para auditoria. Se o produto passar a exigir dono,
 * a checagem entra aqui (comparar `created_by` com `user.id`, liberando admin).
 */

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const recordId = parseRouteId((await params).id);
    if (!recordId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);

    const [existing] = await db.select({ values: listRecords.values }).from(listRecords).where(eq(listRecords.id, recordId)).limit(1);
    if (!existing) return jsonError(MESSAGES.notFound, 404);

    const validation = await validateListRecordValues(body?.values, existing.values);
    if (!validation.ok) return jsonError(validation.message, 422);

    const [updated] = await db
      .update(listRecords)
      .set({ values: validation.values, updated_at: new Date() })
      .where(eq(listRecords.id, recordId))
      .returning();

    if (!updated) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(updated, msg('Registro atualizado com sucesso.', 'Registro actualizado con éxito.', 'Record updated successfully.'));
  } catch (error) {
    console.error('[list-records:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const recordId = parseRouteId((await params).id);
    if (!recordId) return jsonError(MESSAGES.notFound, 404);

    const [deleted] = await db.delete(listRecords).where(eq(listRecords.id, recordId)).returning({ id: listRecords.id });

    if (!deleted) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Registro excluído com sucesso.', 'Registro eliminado con éxito.', 'Record deleted successfully.'));
  } catch (error) {
    console.error('[list-records:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
