import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { getListColumnsRepository } from '@/src/resources/list-column/repositories/getListColumns';
import { createListColumnRepository, type CreateListColumnValues } from '@/src/resources/list-column/repositories/createListColumn';
import { INVALID_COLUMN_TARGET, parseColumnTemplateInput } from '@/libs/settings';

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
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    if (!label || label.length > 150) return jsonError(MESSAGES.invalidPayload, 422);

    let values: CreateListColumnValues;

    if (body?.template !== undefined && body?.template !== null) {
      const template = parseColumnTemplateInput(body.template);
      if (template === false) return jsonError(MESSAGES.invalidPayload, 422);
      values = { field_key: null, sub_path: null, template, label };
    } else {
      const field_key = typeof body?.field_key === 'string' ? body.field_key.trim() : '';
      const sub_path = typeof body?.sub_path === 'string' && body.sub_path.trim() ? body.sub_path.trim() : null;
      if (!field_key) return jsonError(MESSAGES.invalidPayload, 422);
      values = { field_key, sub_path, template: null, label };
    }

    const result = await createListColumnRepository(values);
    if (!result.ok) return jsonError(INVALID_COLUMN_TARGET, 422);

    return jsonOk(result.column, msg('Coluna criada com sucesso.', 'Columna creada con éxito.', 'Column created successfully.'), 201);
  } catch (error) {
    console.error('[settings/columns:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
