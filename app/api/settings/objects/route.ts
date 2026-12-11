import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { FIELD_REFERENCE_MESSAGES, INVALID_PARTS, KEY_PATTERN, parseObjectFieldDrafts } from '@/libs/settings';
import { getObjectsRepository } from '@/src/resources/object/repositories/getObjects';
import { createObjectRepository } from '@/src/resources/object/repositories/createObject';

const OBJECT_KEY_TAKEN = msg('Já existe um objeto com essa chave.', 'Ya existe un objeto con esa clave.', 'An object with this key already exists.');

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/settings/objects', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    return jsonOk(await getObjectsRepository(), MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/objects:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'POST /api/settings/objects' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';

    if (!KEY_PATTERN.test(key) || !name || name.length > 150) return jsonError(MESSAGES.invalidPayload, 422);

    const parsedFields = parseObjectFieldDrafts(body?.fields ?? []);
    if ('error' in parsedFields) return jsonError(parsedFields.error, 422);
    if (parsedFields.drafts.some(draft => draft.id !== null)) return jsonError(MESSAGES.invalidPayload, 422);

    const result = await createObjectRepository({ key, name, drafts: parsedFields.drafts });

    if (!result.ok) {
      if (result.reason === 'key_taken') return jsonError(OBJECT_KEY_TAKEN, 409);

      return jsonError(result.reason === 'invalid_parts' ? INVALID_PARTS : FIELD_REFERENCE_MESSAGES[result.reason], 422);
    }

    return jsonOk(result.object, msg('Objeto criado com sucesso.', 'Objeto creado con éxito.', 'Object created successfully.'), 201);
  } catch (error) {
    console.error('[settings/objects:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
