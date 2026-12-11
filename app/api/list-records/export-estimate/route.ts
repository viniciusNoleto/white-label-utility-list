import 'server-only';

import { requireApiUser } from '@/libs/auth/session';
import { jsonOk, jsonError, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse, READ_RATE_LIMIT } from '@/libs/rateLimiter';
import { parseListRecordsFilters } from '@/libs/list-records-filter';
import { getListRecordsExportEstimateRepository } from '@/src/resources/list-record/repositories/getListRecordsExportEstimate';
import { MAX_EXPORT_ROWS } from '@/libs/list-records-export';

const ESTIMATED_BYTES_PER_CELL = 12;
const ESTIMATED_OVERHEAD_BYTES = 4096;

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/list-records/export-estimate', ...READ_RATE_LIMIT });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const applyFilters = searchParams.get('apply_filters') === 'true';
    const filters = applyFilters ? parseListRecordsFilters(searchParams) : [];

    const { rowCount, columnCount } = await getListRecordsExportEstimateRepository(filters);

    const estimatedBytes = ESTIMATED_OVERHEAD_BYTES + (rowCount + 1) * columnCount * ESTIMATED_BYTES_PER_CELL;

    return jsonOk(
      {
        row_count: rowCount,
        column_count: columnCount,
        estimated_bytes: estimatedBytes,
        max_rows: MAX_EXPORT_ROWS,
        exceeds_limit: rowCount > MAX_EXPORT_ROWS,
      },
      MESSAGES.operationOk,
    );
  } catch (error) {
    console.error('[list-records:export-estimate]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
