import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { FIELD_REFERENCE_MESSAGES, LIST_FIELD_TYPES, NOTHING_TO_UPDATE, parseFieldDefaultValue, parseOptionalId, parseOptionalMask } from '@/libs/settings';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { updateListFieldRepository, type UpdateListFieldPatch } from '@/src/resources/list-field/repositories/updateListField';
import { deleteListFieldRepository } from '@/src/resources/list-field/repositories/deleteListField';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'PUT /api/settings/fields/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const fieldId = parseRouteId((await params).id);
    if (!fieldId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return jsonError(MESSAGES.invalidPayload, 422);

    const patch: UpdateListFieldPatch = {};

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
    if (body.mask !== undefined) {
      const mask = parseOptionalMask(body.mask);
      if (mask === false) return jsonError(MESSAGES.invalidPayload, 422);
      patch.mask = mask ?? null;
    }
    // Validar o padrão exige saber o tipo (e a máscara) que o campo terá: por isso ele só vem junto do `type`.
    if (body.default_value !== undefined) {
      if (patch.type === undefined) return jsonError(MESSAGES.invalidPayload, 422);

      const defaultValue = parseFieldDefaultValue(body.default_value, patch.type, patch.type === EListFieldType.TEXT ? (patch.mask ?? null) : null);
      if (defaultValue === false) return jsonError(MESSAGES.invalidPayload, 422);
      patch.default_value = defaultValue ?? null;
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

    if (Object.keys(patch).length === 0) return jsonError(NOTHING_TO_UPDATE, 422);

    const result = await updateListFieldRepository(fieldId, patch);

    if (!result.ok) {
      return result.reason === 'not_found' ? jsonError(MESSAGES.notFound, 404) : jsonError(FIELD_REFERENCE_MESSAGES[result.reason], 422);
    }

    return jsonOk(result.field, msg('Campo atualizado com sucesso.', 'Campo actualizado con éxito.', 'Field updated successfully.'));
  } catch (error) {
    console.error('[settings/fields:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const retryAfter = await isRateLimited(request, { scope: 'DELETE /api/settings/fields/[id]' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const fieldId = parseRouteId((await params).id);
    if (!fieldId) return jsonError(MESSAGES.notFound, 404);

    if (!await deleteListFieldRepository(fieldId)) return jsonError(MESSAGES.notFound, 404);

    return jsonOk(null, msg('Campo excluído com sucesso.', 'Campo eliminado con éxito.', 'Field deleted successfully.'));
  } catch (error) {
    console.error('[settings/fields:delete]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
