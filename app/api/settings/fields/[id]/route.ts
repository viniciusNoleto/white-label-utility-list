import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { listFields } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId, ApiRouteError } from '@/libs/api';
import { LIST_FIELD_TYPES, NOTHING_TO_UPDATE, parseOptionalId, removeOrphanColumns, validateFieldReferences } from '@/libs/settings';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const fieldId = parseRouteId((await params).id);
    if (!fieldId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return jsonError(MESSAGES.invalidPayload, 422);

    const patch: Partial<typeof listFields.$inferInsert> = {};

    if (body.label !== undefined) {
      const label = String(body.label).trim();
      if (!label || label.length > 150) return jsonError(MESSAGES.invalidPayload, 422);
      patch.label = label;
    }
    if (body.required !== undefined) patch.required = !!body.required;
    if (body.type !== undefined) {
      if (!LIST_FIELD_TYPES.includes(body.type)) return jsonError(MESSAGES.invalidPayload, 422);
      patch.type = body.type;
    }
    if (body.internal_list_id !== undefined) {
      const internalListId = parseOptionalId(body.internal_list_id);
      if (internalListId === false) return jsonError(MESSAGES.invalidPayload, 422);
      patch.internal_list_id = internalListId ?? null;
    }
    if (body.object_id !== undefined) {
      const objectId = parseOptionalId(body.object_id);
      if (objectId === false) return jsonError(MESSAGES.invalidPayload, 422);
      patch.object_id = objectId ?? null;
    }
    if (body.position !== undefined) {
      const position = Number(body.position);
      if (!Number.isInteger(position) || position < 0) return jsonError(MESSAGES.invalidPayload, 422);
      patch.position = position;
    }

    // `.set({})` gera um UPDATE sem colunas, que o Drizzle recusa (500). Body sem nada útil é 422.
    if (Object.keys(patch).length === 0) return jsonError(NOTHING_TO_UPDATE, 422);

    const updated = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(listFields).where(eq(listFields.id, fieldId)).limit(1);
      if (!current) throw new ApiRouteError(MESSAGES.notFound, 404);

      const next = { ...current, ...patch };

      // As referências só valem para o tipo correspondente; trocar de tipo limpa a outra.
      if (next.type !== EListFieldType.SELECT) patch.internal_list_id = null;
      if (next.type !== EListFieldType.OBJECT) patch.object_id = null;

      const referenceError = await validateFieldReferences(tx, {
        type: next.type,
        internalListId: next.type === EListFieldType.SELECT ? next.internal_list_id : null,
        objectId: next.type === EListFieldType.OBJECT ? next.object_id : null,
      });
      if (referenceError) throw new ApiRouteError(referenceError);

      const [row] = await tx.update(listFields).set(patch).where(eq(listFields.id, fieldId)).returning();

      // Deixou de ser objeto (ou trocou de objeto): colunas de subcampo que não existem mais saem junto.
      if (patch.type !== undefined || patch.object_id !== undefined) await removeOrphanColumns(tx);

      return row;
    });

    return jsonOk(updated, msg('Campo atualizado com sucesso.', 'Campo actualizado con éxito.', 'Field updated successfully.'));
  } catch (error) {
    if (error instanceof ApiRouteError) return jsonError(error.apiMessage, error.status);

    console.error('[settings/fields:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const fieldId = parseRouteId((await params).id);
    if (!fieldId) return jsonError(MESSAGES.notFound, 404);

    // Os valores ficam preservados nos registros (o jsonb não é tocado), mas as colunas
    // que apontavam para o campo saem junto — antes ficavam órfãs, vazias na tabela e no export.
    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx.delete(listFields).where(eq(listFields.id, fieldId)).returning({ id: listFields.id });
      if (row) await removeOrphanColumns(tx);
      return row;
    });

    if (!deleted) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Campo excluído com sucesso.', 'Campo eliminado con éxito.', 'Field deleted successfully.'));
  } catch (error) {
    console.error('[settings/fields:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
