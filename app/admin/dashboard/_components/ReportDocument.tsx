'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import { BRAND_NAME } from '@/src/shared/constants/brand';
import { cn } from '@/src/libs/utils';
import { formatShare } from './summaryModel';
import { formatFieldList, formatReportDate, type DashboardReportContent, type DashboardReportRequest } from './report';
import { SummaryChart } from './SummaryChart';
import { SummaryCrossTable } from './SummaryCrossTable';

const COLOR_SCHEME_ATTRIBUTE = 'data-mantine-color-scheme';
const PORTRAIT_MAX_COLUMNS = 8;

// O papel é sempre claro: com o tema escuro ativo, as variantes `dark:` imprimiriam texto claro.
function usePrintOnMount(onDone: () => void) {
  useEffect(() => {
    const html = document.documentElement;
    const previousScheme = html.getAttribute(COLOR_SCHEME_ATTRIBUTE);
    html.setAttribute(COLOR_SCHEME_ATTRIBUTE, 'light');

    const timeout = window.setTimeout(() => window.print(), 150);
    window.addEventListener('afterprint', onDone, { once: true });

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('afterprint', onDone);
      if (previousScheme) html.setAttribute(COLOR_SCHEME_ATTRIBUTE, previousScheme);
    };
  }, [onDone]);
}

export function ReportDocument({ content, request, author, onDone }: {
  content: DashboardReportContent;
  request: DashboardReportRequest;
  author: string;
  onDone: () => void;
}) {
  const { t, i18n } = useTranslation();

  usePrintOnMount(onDone);

  return createPortal(
    <div className="report-print-root bg-white text-gray-900">
      <article className="flex flex-col gap-6 text-[13px]">
        <header className="flex items-end justify-between gap-6 pb-4 border-b-2 border-gray-900">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-gray-500">
              {BRAND_NAME}
            </span>

            <h1 className="font-serif text-2xl font-semibold leading-tight">
              {request.title}
            </h1>
          </div>

          <span className="text-xs text-right text-gray-500">
            {t('dashboard.report.generatedBy', { author, date: formatReportDate(request.generatedAt, i18n.language) })}
          </span>
        </header>

        <UtilsIf condition={!!request.notes.trim()}>
          {() => (
            <p className="whitespace-pre-line text-gray-700">
              {request.notes.trim()}
            </p>
          )}
        </UtilsIf>

        <section className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 p-4 rounded-md bg-gray-50 print-exact">
          <span className="text-gray-500">
            {t('dashboard.report.groupedBy')}
          </span>

          <span className="font-medium">
            {formatFieldList(content.fields, i18n.language)}
          </span>

          <span className="text-gray-500">
            {t('dashboard.report.filters')}
          </span>

          <span className="font-medium">
            {content.filters.length > 0
              ? content.filters.map(filter => `${filter.label}: ${filter.values.join(', ')}`).join(' · ')
              : t('dashboard.report.noFilters')}
          </span>
        </section>

        <section className="flex flex-wrap gap-x-10 gap-y-3">
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">
              {t('dashboard.total')}
            </span>

            <span className="text-3xl font-semibold">
              {content.summary.total}
            </span>
          </div>

          <UtilsFor
            each={content.distinct}
            eachKey={({ item }) => item.label}
          >
            {({ item }) => (
              <div className="flex flex-col">
                <span className="text-xs text-gray-500">
                  {item.label}
                </span>

                <span className="text-3xl font-semibold">
                  {item.count}
                </span>
              </div>
            )}
          </UtilsFor>
        </section>

        <section className="flex flex-col gap-2 break-inside-avoid">
          <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-gray-500">
            {t('dashboard.highlights.title')}
          </h2>

          <ol className="flex flex-col divide-y divide-gray-100 border-y border-gray-100">
            <UtilsFor
              each={content.highlights}
              eachKey={({ item }) => item.key}
            >
              {({ item, index }) => (
                <li className="flex items-center gap-3 py-1.5">
                  <span className="w-5 font-mono text-xs text-gray-400">
                    {index + 1}
                  </span>

                  <span className="flex-1">
                    {item.labels.join(' · ')}
                  </span>

                  <span className="font-semibold tabular-nums">
                    {content.percent ? formatShare(item.share) : item.count}
                  </span>

                  <span className="w-12 text-right tabular-nums text-gray-500">
                    {content.percent ? item.count : formatShare(item.share)}
                  </span>
                </li>
              )}
            </UtilsFor>
          </ol>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-gray-500">
            {t(`dashboard.chartTypes.${content.chartType}`)}
          </h2>

          <SummaryChart
            summary={content.summary}
            fields={content.fields}
            labels={content.labels}
            chartType={content.chartType}
            percent={content.percent}
            compact
          />
        </section>

        <section className={cn('report-page-break', content.crossTable.columnValues.length > PORTRAIT_MAX_COLUMNS && 'report-wide-page')}>
          <SummaryCrossTable
            table={content.crossTable}
            loading={false}
            percent={content.percent}
          />
        </section>
      </article>
    </div>,
    document.body,
  );
}
