import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { internalLists, listFields, objectFields } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { NOTHING_TO_UPDATE } from '@/libs/settings';

const LIST_IN_USE = msg(
  'Esta lista está em uso por um campo (ou por uma parte de objeto) e não pode ser excluída.',
  'Esta lista está en uso por un campo (o por una parte de objeto) y no puede eliminarse.',
  'This list is in use by a field (or by an object part) and cannot be deleted.',
);

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const patch: Partial<typeof internalLists.$inferInsert> = {};

    if (body?.name !== undefined) {
      const name = String(body.name).trim();
      if (!name || name.length > 150) return jsonError(MESSAGES.invalidPayload, 422);
      patch.name = name;
    }
    if (body?.display_style !== undefined) patch.display_style = body.display_style === 'badge' ? 'badge' : 'text';

    if (Object.keys(patch).length === 0) return jsonError(NOTHING_TO_UPDATE, 422);

    const [updated] = await db
      .update(internalLists)
      .set(patch)
      .where(eq(internalLists.id, listId))
      .returning();

    if (!updated) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(updated, msg('Lista atualizada com sucesso.', 'Lista actualizada con éxito.', 'List updated successfully.'));
  } catch (error) {
    console.error('[settings/lists:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    // Antes só olhava `list_fields`; uma parte de objeto usando a lista estourava a FK
    // (`object_fields.internal_list_id`, NO ACTION) e o admin via um 500 genérico.
    const [[usedByField], [usedByObjectField]] = await Promise.all([
      db.select({ id: listFields.id }).from(listFields).where(eq(listFields.internal_list_id, listId)).limit(1),
      db.select({ id: objectFields.id }).from(objectFields).where(eq(objectFields.internal_list_id, listId)).limit(1),
    ]);

    if (usedByField || usedByObjectField) return jsonError(LIST_IN_USE, 409);

    const [deleted] = await db.delete(internalLists).where(eq(internalLists.id, listId)).returning({ id: internalLists.id });

    if (!deleted) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Lista excluída com sucesso.', 'Lista eliminada con éxito.', 'List deleted successfully.'));
  } catch (error) {
    console.error('[settings/lists:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
