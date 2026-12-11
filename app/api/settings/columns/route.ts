import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { getListColumnsRepository } from '@/src/resources/list-column/repositories/getListColumns';
import { createListColumnRepository } from '@/src/resources/list-column/repositories/createListColumn';

const INVALID_TARGET = msg(
  'A coluna aponta para um campo (ou subcampo) que não existe.',
  'La columna apunta a un campo (o subcampo) que no existe.',
  'The column points to a field (or sub-field) that does not exist.',
);

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/settings/columns', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    return jsonOk(await getListColumnsRepository(), MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/columns:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'POST /api/settings/columns' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const field_key = typeof body?.field_key === 'string' ? body.field_key.trim() : '';
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const sub_path = typeof body?.sub_path === 'string' && body.sub_path.trim() ? body.sub_path.trim() : null;

    if (!field_key || !label || label.length > 150) return jsonError(MESSAGES.invalidPayload, 422);

    const result = await createListColumnRepository({ field_key, sub_path, label });
    if (!result.ok) return jsonError(INVALID_TARGET, 422);

    return jsonOk(result.column, msg('Coluna criada com sucesso.', 'Columna creada con éxito.', 'Column created successfully.'), 201);
  } catch (error) {
    console.error('[settings/columns:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
