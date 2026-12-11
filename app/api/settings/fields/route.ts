import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { FIELD_REFERENCE_MESSAGES, KEY_PATTERN, LIST_FIELD_TYPES, parseFieldDefaultValue, parseOptionalId, parseOptionalMask } from '@/libs/settings';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { getListFieldsRepository } from '@/src/resources/list-field/repositories/getListFields';
import { createListFieldRepository } from '@/src/resources/list-field/repositories/createListField';

const FIELD_KEY_TAKEN = msg('Já existe um campo com essa chave.', 'Ya existe un campo con esa clave.', 'A field with this key already exists.');

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/settings/fields', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    return jsonOk(await getListFieldsRepository(), MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/fields:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'POST /api/settings/fields' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const type = body?.type;
    const internalListId = parseOptionalId(body?.internal_list_id);
    const objectId = parseOptionalId(body?.object_id);
    const mask = parseOptionalMask(body?.mask);
    const fieldMask = type === EListFieldType.TEXT ? (mask || null) : null;
    const defaultValue = parseFieldDefaultValue(body?.default_value, type, fieldMask);

    if (
      !KEY_PATTERN.test(key) || !label || label.length > 150 || !LIST_FIELD_TYPES.includes(type)
      || internalListId === false || objectId === false || mask === false || defaultValue === false
    ) {
      return jsonError(MESSAGES.invalidPayload, 422);
    }

    const result = await createListFieldRepository({
      key,
      label,
      type,
      required: !!body.required,
      mask: fieldMask,
      default_value: defaultValue ?? null,
      internal_list_id: type === EListFieldType.SELECT ? (internalListId ?? null) : null,
      object_id: type === EListFieldType.OBJECT ? (objectId ?? null) : null,
    });

    if (!result.ok) {
      return result.reason === 'key_taken' ? jsonError(FIELD_KEY_TAKEN, 409) : jsonError(FIELD_REFERENCE_MESSAGES[result.reason], 422);
    }

    return jsonOk(result.field, msg('Campo criado com sucesso.', 'Campo creado con éxito.', 'Field created successfully.'), 201);
  } catch (error) {
    console.error('[settings/fields:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
