'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { UtilsTable } from '@/src/components/utils/Table';
import { cn } from '@/src/libs/utils';
import { formatShare, shareOf, type CrossTable } from './summaryModel';

type CrossTableRow = Record<string, string | number | boolean> & { key: string; isTotal: boolean };

export function SummaryCrossTable({ table, loading, percent }: { table: CrossTable; loading: boolean; percent: boolean }) {
  const { t } = useTranslation();

  const columns = useMemo(() => ({
    ...Object.fromEntries(table.rowFields.map((field, index) => [`d${index}`, field.label])),
    ...Object.fromEntries(table.columnValues.map((column, index) => [`c${index}`, column.label])),
    total: t('dashboard.table.total'),
  }), [table, t]);

  const rows = useMemo((): CrossTableRow[] => {
    const display = (count: number, total: number) => percent ? formatShare(shareOf(count, total)) : count;
    const toCounts = (counts: Record<string, number>, total: number) => Object.fromEntries(table.columnValues.map((column, index) => [`c${index}`, display(counts[column.value] ?? 0, total)]));

    const bodyRows = table.rows.map(row => ({
      key: row.key,
      isTotal: false,
      ...Object.fromEntries(row.labels.map((label, index) => [`d${index}`, label])),
      ...toCounts(row.counts, row.total),
      total: display(row.total, table.total),
    }));

    if (bodyRows.length < 2) return bodyRows;

    return [
      ...bodyRows,
      {
        key: 'total',
        isTotal: true,
        ...Object.fromEntries(table.rowFields.map((_, index) => [`d${index}`, index === 0 ? t('dashboard.table.total') : ''])),
        ...toCounts(table.columnTotals, table.total),
        total: display(table.total, table.total),
      },
    ];
  }, [table, percent, t]);

  const renderCells = useMemo(
    () => Object.fromEntries(Object.keys(columns).map(column => [column, (ctx: { item: CrossTableRow }) => renderCell(column, ctx.item)])),
    [columns],
  );

  return (
    <UtilsTable
      title={percent ? t('dashboard.table.titlePercent') : t('dashboard.table.title')}
      rows={rows}
      rowKey={({ item }) => item.key}
      columns={columns}
      renderCells={renderCells}
      loading={loading}
      emptyText={t('dashboard.chart.noData')}
    />
  );
}

function renderCell(column: string, item: CrossTableRow) {
  const value = item[column];

  const className = cn(
    column.startsWith('d') ? 'whitespace-nowrap' : 'tabular-nums',
    (item.isTotal || column === 'total') && 'font-semibold text-gray-900 dark:text-gray-100',
    (value === 0 || value === '0%') && 'text-gray-300 dark:text-neutral-600',
  );

  return (
    <span className={className}>
      {String(value)}
    </span>
  );
}
