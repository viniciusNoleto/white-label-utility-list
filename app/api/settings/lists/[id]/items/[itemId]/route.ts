import { and, eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { internalListItems } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId, ApiRouteError } from '@/libs/api';
import { EInternalListItemColor } from '@/src/resources/internal-list/enums/InternalListItemColor';
import { ensureItemLabelAvailable, NOTHING_TO_UPDATE, renameItemInRecords } from '@/libs/settings';

const ITEM_COLORS: readonly string[] = Object.values(EInternalListItemColor);

export async function PUT(request: Request, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const { id, itemId } = await params;
    const listId = parseRouteId(id);
    const parsedItemId = parseRouteId(itemId);
    if (!listId || !parsedItemId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const patch: Partial<typeof internalListItems.$inferInsert> = {};

    if (body?.label !== undefined) {
      const label = String(body.label).trim();
      if (!label || label.length > 255) return jsonError(MESSAGES.invalidPayload, 422);
      patch.label = label;
    }
    if (body?.position !== undefined) {
      const position = Number(body.position);
      if (!Number.isInteger(position) || position < 0) return jsonError(MESSAGES.invalidPayload, 422);
      patch.position = position;
    }
    if (body?.color !== undefined) {
      const color = body.color ? String(body.color) : null;
      if (color !== null && !ITEM_COLORS.includes(color)) return jsonError(MESSAGES.invalidPayload, 422);
      patch.color = color;
    }

    if (Object.keys(patch).length === 0) return jsonError(NOTHING_TO_UPDATE, 422);

    const updated = await db.transaction(async (tx) => {
      const itemScope = and(eq(internalListItems.id, parsedItemId), eq(internalListItems.list_id, listId));
      const [current] = await tx.select().from(internalListItems).where(itemScope).limit(1);
      if (!current) throw new ApiRouteError(MESSAGES.notFound, 404);

      if (patch.label !== undefined && patch.label !== current.label) {
        const duplicated = await ensureItemLabelAvailable(tx, listId, patch.label, parsedItemId);
        if (duplicated) throw new ApiRouteError(duplicated, 409);

        await renameItemInRecords(tx, listId, current.label, patch.label);
      }

      const [row] = await tx.update(internalListItems).set(patch).where(itemScope).returning();
      return row;
    });

    return jsonOk(updated, msg('Item atualizado com sucesso.', 'Elemento actualizado con éxito.', 'Item updated successfully.'));
  } catch (error) {
    if (error instanceof ApiRouteError) return jsonError(error.apiMessage, error.status);

    console.error('[settings/lists/items:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const { id, itemId } = await params;
    const listId = parseRouteId(id);
    const parsedItemId = parseRouteId(itemId);
    if (!listId || !parsedItemId) return jsonError(MESSAGES.notFound, 404);

    // Registros que usavam o item mantêm o rótulo antigo (dado histórico); a validação
    // de registros aceita esse valor enquanto ele não for alterado.
    const [deleted] = await db
      .delete(internalListItems)
      .where(and(eq(internalListItems.id, parsedItemId), eq(internalListItems.list_id, listId)))
      .returning({ id: internalListItems.id });

    if (!deleted) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Item removido com sucesso.', 'Elemento eliminado con éxito.', 'Item removed successfully.'));
  } catch (error) {
    console.error('[settings/lists/items:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
