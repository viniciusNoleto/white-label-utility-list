import type { TFunction } from 'i18next';
import type { ListRecordsSummary } from '@/src/resources/list-record/models/ListRecordsSummary';
import type { ChartType } from './chartType';
import { formatShare, formatSummaryValue, shareOf, type CrossTable, type SummaryField, type SummaryHighlight, type SummaryLabels } from './summaryModel';

export type ReportFormat = 'pdf' | 'xlsx';

export type DashboardReportContent = {
  summary: ListRecordsSummary;
  fields: SummaryField[];
  labels: SummaryLabels;
  filters: { label: string; values: string[] }[];
  distinct: { label: string; count: number }[];
  highlights: SummaryHighlight[];
  crossTable: CrossTable;
  chartType: ChartType;
  percent: boolean;
};

export type DashboardReportRequest = {
  title: string;
  notes: string;
  generatedAt: Date;
};

export function formatReportDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(date);
}

export function formatFieldList(fields: SummaryField[], locale: string) {
  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(fields.map(field => field.label));
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'report';
}

export async function downloadDashboardReportWorkbook({ content, request, author, t, locale }: {
  content: DashboardReportContent;
  request: DashboardReportRequest;
  author: string;
  t: TFunction;
  locale: string;
}) {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  const bold = { bold: true };

  const overview = workbook.addWorksheet(t('dashboard.report.sheets.overview'));
  overview.columns = [{ width: 32 }, { width: 60 }];
  overview.addRow([request.title]).font = { bold: true, size: 14 };
  overview.addRow([t('dashboard.report.generatedBy', { author, date: formatReportDate(request.generatedAt, locale) })]);
  if (request.notes.trim()) overview.addRow([request.notes.trim()]);
  overview.addRow([]);
  overview.addRow([t('dashboard.report.groupedBy'), formatFieldList(content.fields, locale)]);
  overview.addRow([t('dashboard.report.filters'), content.filters.length > 0 ? content.filters.map(filter => `${filter.label}: ${filter.values.join(', ')}`).join(' · ') : t('dashboard.report.noFilters')]);
  overview.addRow([t('dashboard.total'), content.summary.total]);

  for (const item of content.distinct) overview.addRow([item.label, item.count]);

  overview.addRow([]);
  overview.addRow([t('dashboard.highlights.title')]).font = bold;

  for (const highlight of content.highlights) overview.addRow([highlight.labels.join(' · '), `${highlight.count} (${formatShare(highlight.share)})`]);

  const { crossTable } = content;
  const cross = workbook.addWorksheet(t('dashboard.report.sheets.crossTable'));
  cross.addRow([...crossTable.rowFields.map(field => field.label), ...crossTable.columnValues.map(column => column.label), t('dashboard.table.total')]).font = bold;

  for (const row of crossTable.rows) {
    cross.addRow([...row.labels, ...crossTable.columnValues.map(column => row.counts[column.value] ?? 0), row.total]);
  }

  cross.addRow([
    ...crossTable.rowFields.map((_, index) => index === 0 ? t('dashboard.table.total') : ''),
    ...crossTable.columnValues.map(column => crossTable.columnTotals[column.value] ?? 0),
    crossTable.total,
  ]).font = bold;

  cross.columns.forEach((column, index) => {
    column.width = index < crossTable.rowFields.length ? 24 : 14;
  });

  if (content.percent) {
    const crossShare = workbook.addWorksheet(t('dashboard.report.sheets.crossTablePercent'));
    crossShare.addRow([...crossTable.rowFields.map(field => field.label), ...crossTable.columnValues.map(column => column.label), t('dashboard.report.share')]).font = bold;

    for (const row of crossTable.rows) {
      crossShare.addRow([...row.labels, ...crossTable.columnValues.map(column => shareOf(row.counts[column.value] ?? 0, row.total)), shareOf(row.total, crossTable.total)]);
    }

    crossShare.addRow([
      ...crossTable.rowFields.map((_, index) => index === 0 ? t('dashboard.table.total') : ''),
      ...crossTable.columnValues.map(column => shareOf(crossTable.columnTotals[column.value] ?? 0, crossTable.total)),
      1,
    ]).font = bold;

    crossShare.columns.forEach((column, index) => {
      column.width = index < crossTable.rowFields.length ? 24 : 14;
      if (index >= crossTable.rowFields.length) column.numFmt = '0.0%';
    });
  }

  const combinations = workbook.addWorksheet(t('dashboard.report.sheets.combinations'));
  combinations.addRow([...content.fields.map(field => field.label), t('dashboard.report.count'), t('dashboard.report.share')]).font = bold;

  for (const group of content.summary.groups) {
    combinations.addRow([
      ...group.values.map((value, index) => formatSummaryValue(content.fields[index], value, content.labels)),
      group.count,
      shareOf(group.count, content.summary.total),
    ]);
  }

  combinations.getColumn(content.fields.length + 2).numFmt = '0.0%';
  combinations.columns.forEach((column) => {
    column.width = 22;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const anchor = document.createElement('a');
  const filename = `${slugify(request.title)}-${request.generatedAt.toISOString().slice(0, 10)}.xlsx`;

  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return filename;
}
