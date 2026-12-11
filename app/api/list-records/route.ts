import 'server-only';

import { requireApiUser } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { parseListRecordsFilters } from '@/libs/list-records-filter';
import { validateListRecordValues } from '@/libs/list-records-validation';
import { getListRecordsRepository } from '@/src/resources/list-record/repositories/getListRecords';
import { createListRecordRepository } from '@/src/resources/list-record/repositories/createListRecord';

const MAX_PER_PAGE = 100;

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/list-records', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1);
    const perPage = Math.min(MAX_PER_PAGE, Math.max(1, Math.floor(Number(searchParams.get('per_page'))) || 15));

    const records = await getListRecordsRepository({ filters: parseListRecordsFilters(searchParams), page, perPage });

    return jsonOk(records, MESSAGES.operationOk);
  } catch (error) {
    console.error('[list-records:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'POST /api/list-records' });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { user, response } = await requireApiUser(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);

    const validation = await validateListRecordValues(body?.values);
    if (!validation.ok) return jsonError(validation.message, 422);

    const created = await createListRecordRepository({ values: validation.values, createdBy: user.id });

    return jsonOk(created, msg('Registro criado com sucesso.', 'Registro creado con éxito.', 'Record created successfully.'), 201);
  } catch (error) {
    console.error('[list-records:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
