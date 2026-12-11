import 'server-only';

import ExcelJS from 'exceljs';
import { requireApiUser } from '@/libs/auth/session';
import { jsonError, MESSAGES } from '@/libs/api';
import { isRateLimited, rateLimitResponse } from '@/libs/rateLimiter';
import { parseListRecordsFilters } from '@/libs/list-records-filter';
import { getListRecordsExportRepository } from '@/src/resources/list-record/repositories/getListRecordsExport';
import { EXPORT_TOO_LARGE, MAX_EXPORT_ROWS, exportFileName, exportSheetName, resolveExportLocale } from '@/libs/list-records-export';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

function formatCellValue(values: Record<string, any>, column: { field_key: string; sub_path: string | null }, fieldsByKey: Record<string, { type: string }>) {
  const raw = column.sub_path ? values[column.field_key]?.[column.sub_path] : values[column.field_key];

  if (raw === null || raw === undefined || raw === '') return '';

  const field = fieldsByKey[column.field_key];

  if (field?.type === EListFieldType.DATE && typeof raw === 'string') {
    const [year, month, day] = raw.split('-');
    if (year && month && day) return `${day}/${month}/${year}`;
  }

  return typeof raw === 'number' ? raw : String(raw);
}

export async function GET(request: Request) {
  const retryAfter = await isRateLimited(request, { scope: 'GET /api/list-records/export', limit: 10 });
  if (retryAfter) return rateLimitResponse(retryAfter);

  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const applyFilters = searchParams.get('apply_filters') === 'true';
    const locale = resolveExportLocale(searchParams.get('locale'));
    const filters = applyFilters ? parseListRecordsFilters(searchParams) : [];

    const exportData = await getListRecordsExportRepository({ filters, maxRows: MAX_EXPORT_ROWS });
    if (!exportData.ok) return jsonError(EXPORT_TOO_LARGE, 413);

    const { columns: sortedColumns, fields, records } = exportData;
    const fieldsByKey = Object.fromEntries(fields.map(field => [field.key, field]));

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(exportSheetName(locale));

    worksheet.addRow(sortedColumns.map(column => column.label));

    for (const record of records) {
      worksheet.addRow(sortedColumns.map(column => formatCellValue(record.values as Record<string, any>, column, fieldsByKey)));
    }

    const buffer = await workbook.xlsx.writeBuffer();

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${exportFileName(locale)}"`,
      },
    });
  } catch (error) {
    console.error('[list-records:export]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
