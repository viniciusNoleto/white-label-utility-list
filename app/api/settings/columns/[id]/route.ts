import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { listColumns } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { NOTHING_TO_UPDATE } from '@/libs/settings';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const columnId = parseRouteId((await params).id);
    if (!columnId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const patch: Partial<typeof listColumns.$inferInsert> = {};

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

    const [updated] = await db
      .update(listColumns)
      .set(patch)
      .where(eq(listColumns.id, columnId))
      .returning();

    if (!updated) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(updated, msg('Coluna atualizada com sucesso.', 'Columna actualizada con éxito.', 'Column updated successfully.'));
  } catch (error) {
    console.error('[settings/columns:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const columnId = parseRouteId((await params).id);
    if (!columnId) return jsonError(MESSAGES.notFound, 404);

    const [deleted] = await db.delete(listColumns).where(eq(listColumns.id, columnId)).returning({ id: listColumns.id });

    if (!deleted) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Coluna excluída com sucesso.', 'Columna eliminada con éxito.', 'Column deleted successfully.'));
  } catch (error) {
    console.error('[settings/columns:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
