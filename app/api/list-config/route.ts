import 'server-only';

import { requireApiUser } from '@/libs/auth/session';
import { jsonOk, jsonError, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { getListConfigRepository } from '@/src/resources/list-config/repositories/getListConfig';

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/list-config', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    return jsonOk(await getListConfigRepository(), MESSAGES.operationOk);
  } catch (error) {
    console.error('[list-config:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
