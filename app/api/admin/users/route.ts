import 'server-only';

import { requireApiAdmin } from '@/libs/auth/session';
import { jsonOk, jsonError, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { getUsersRepository } from '@/src/resources/user/repositories/getUsers';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';

const USER_STATUSES: readonly string[] = Object.values(EUserStatus);

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/admin/users', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const status = new URL(request.url).searchParams.get('status');

    const users = await getUsersRepository({ status: status && USER_STATUSES.includes(status) ? status as `${EUserStatus}` : undefined });

    return jsonOk(users, MESSAGES.operationOk);
  } catch (error) {
    console.error('[admin/users:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
