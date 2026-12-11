import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { KEY_PATTERN } from '@/libs/settings';
import { EInternalListDisplayStyle } from '@/src/resources/internal-list/enums/InternalListDisplayStyle';
import { getInternalListsRepository } from '@/src/resources/internal-list/repositories/getInternalLists';
import { createInternalListRepository } from '@/src/resources/internal-list/repositories/createInternalList';

const LIST_KEY_TAKEN = msg('Já existe uma lista com essa chave.', 'Ya existe una lista con esa clave.', 'A list with this key already exists.');

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/settings/lists', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    return jsonOk(await getInternalListsRepository(), MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/lists:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'POST /api/settings/lists' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const display_style = body?.display_style === EInternalListDisplayStyle.BADGE ? EInternalListDisplayStyle.BADGE : EInternalListDisplayStyle.TEXT;

    if (!KEY_PATTERN.test(key) || !name || name.length > 150) return jsonError(MESSAGES.invalidPayload, 422);

    const created = await createInternalListRepository({ key, name, display_style });
    if (!created) return jsonError(LIST_KEY_TAKEN, 409);

    return jsonOk(created, msg('Lista criada com sucesso.', 'Lista creada con éxito.', 'List created successfully.'), 201);
  } catch (error) {
    console.error('[settings/lists:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
