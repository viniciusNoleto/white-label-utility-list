import { eq, max } from 'drizzle-orm';
import { db } from '@/libs/db';
import { internalLists, internalListItems } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { EInternalListItemColor } from '@/src/resources/internal-list/enums/InternalListItemColor';
import { ensureItemLabelAvailable } from '@/libs/settings';

const ITEM_COLORS: readonly string[] = Object.values(EInternalListItemColor);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const listId = parseRouteId((await params).id);
    if (!listId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const color = typeof body?.color === 'string' && body.color ? body.color : null;

    if (!label || label.length > 255 || (color !== null && !ITEM_COLORS.includes(color))) return jsonError(MESSAGES.invalidPayload, 422);

    const [list] = await db.select({ id: internalLists.id }).from(internalLists).where(eq(internalLists.id, listId)).limit(1);
    if (!list) return jsonError(MESSAGES.notFound, 404);

    const duplicated = await ensureItemLabelAvailable(db, listId, label);
    if (duplicated) return jsonError(duplicated, 409);

    const [{ value: maxPosition }] = await db
      .select({ value: max(internalListItems.position) })
      .from(internalListItems)
      .where(eq(internalListItems.list_id, listId));

    const [created] = await db.insert(internalListItems).values({
      list_id: listId,
      label,
      color,
      position: (maxPosition ?? -1) + 1,
    }).returning();

    return jsonOk(created, msg('Item adicionado com sucesso.', 'Elemento agregado con éxito.', 'Item added successfully.'), 201);
  } catch (error) {
    console.error('[settings/lists/items:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
