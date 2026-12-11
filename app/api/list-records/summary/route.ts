import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { parseListRecordsSummaryQuery } from '@/libs/list-records-summary';
import { getListRecordsSummaryRepository } from '@/src/resources/list-record/repositories/getListRecordsSummary';

const INVALID_SUMMARY_FIELD = msg(
  'Só é possível agrupar e filtrar por campos de seleção ou de data (por mês ou ano).',
  'Solo se puede agrupar y filtrar por campos de selección o de fecha (por mes o año).',
  'You can only group and filter by select fields or date fields (by month or year).',
);

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/list-records/summary', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const query = parseListRecordsSummaryQuery(new URL(request.url).searchParams);
    if (!query) return jsonError(MESSAGES.invalidPayload, 422);

    const result = await getListRecordsSummaryRepository(query);
    if (!result.ok) return jsonError(INVALID_SUMMARY_FIELD, 422);

    return jsonOk(result.summary, MESSAGES.operationOk);
  } catch (error) {
    console.error('[list-records/summary:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
