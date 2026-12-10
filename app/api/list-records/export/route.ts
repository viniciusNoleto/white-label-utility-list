import ExcelJS from 'exceljs';
import { count, desc } from 'drizzle-orm';
import { db } from '@/libs/db';
import { listRecords, listColumns, listFields } from '@/db/schema';
import { requireApiUser } from '@/libs/auth/dal';
import { jsonError, MESSAGES } from '@/libs/api';
import { parseListRecordsFilters, buildListRecordsFilterCondition } from '@/libs/list-records-filter';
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
  const { response } = await requireApiUser(request);
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const applyFilters = searchParams.get('apply_filters') === 'true';
    const locale = resolveExportLocale(searchParams.get('locale'));
    const filters = applyFilters ? parseListRecordsFilters(searchParams) : [];
    const searchCondition = await buildListRecordsFilterCondition(filters);

    // Conta antes de carregar: a planilha é montada inteira em memória.
    const [{ value: rowCount }] = await db.select({ value: count() }).from(listRecords).where(searchCondition);
    if (rowCount > MAX_EXPORT_ROWS) return jsonError(EXPORT_TOO_LARGE, 413);

    const [columns, fields, records] = await Promise.all([
      db.select().from(listColumns),
      db.select().from(listFields),
      db
        .select({ values: listRecords.values })
        .from(listRecords)
        .where(searchCondition)
        .orderBy(desc(listRecords.created_at), desc(listRecords.id))
        .limit(MAX_EXPORT_ROWS),
    ]);

    const sortedColumns = [...columns].sort((a, b) => a.position - b.position);
    const fieldsByKey = Object.fromEntries(fields.map(field => [field.key, field]));

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(exportSheetName(locale));

    worksheet.addRow(sortedColumns.map(column => column.label));

    for (const record of records) {
      worksheet.addRow(sortedColumns.map(column => formatCellValue(record.values, column, fieldsByKey)));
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
