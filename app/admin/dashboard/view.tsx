'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Modal } from '@mantine/core';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { UtilsCard } from '@/src/components/utils/Card';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import { FormButton } from '@/src/components/form/Button';
import { FormSegmentedControl } from '@/src/components/form/SegmentedControl';
import { cn } from '@/src/libs/utils';
import { getListConfigService, GET_LIST_CONFIG_KEY } from '@/src/resources/list-config/services/getListConfig';
import { getListRecordsSummaryService, GET_LIST_RECORDS_SUMMARY_KEY, type GetListRecordsSummaryServiceQuery } from '@/src/resources/list-record/services/getListRecordsSummary';
import { useGenerateListRecordsReportLogicData, GenerateListRecordsReportLogicComponent } from '@/src/resources/list-record/logics/GenerateListRecordsReport';
import {
  buildCrossTable,
  createSummaryFilterRow,
  formatShare,
  formatSummaryValue,
  getDistinctValueCounts,
  getSummaryFields,
  getSummaryHighlights,
  resolveSummaryField,
  type SummaryField,
  type SummaryFilterRow,
  type SummaryLabels,
} from './_components/summaryModel';
import { CHART_TYPES, resolveChartType, type ChartType } from './_components/chartType';
import { formatFieldList, type DashboardReportContent, type DashboardReportRequest } from './_components/report';
import { AnalysisPanel } from './_components/AnalysisPanel';
import { SummaryChart } from './_components/SummaryChart';
import { SummaryCrossTable } from './_components/SummaryCrossTable';
import { ReportDocument } from './_components/ReportDocument';

function parseGroupByParam(raw: string | null): string[] {
  if (!raw) return [];

  return [...new Set(raw.split(',').filter(Boolean))];
}

function parseFiltersParam(raw: string | null): SummaryFilterRow[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];

    return Object.entries(parsed)
      .filter((entry): entry is [string, unknown[]] => Array.isArray(entry[1]))
      .map(([path, values]) => createSummaryFilterRow(path, values.filter((value): value is string => typeof value === 'string')));
  } catch {
    return [];
  }
}

export function AdminDashboardView({ author }: { author: string }) {
  return (
    <Suspense fallback={null}>
      <AdminDashboardViewContent author={author} />
    </Suspense>
  );
}

function AdminDashboardViewContent({ author }: { author: string }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data: configData } = useQuery({
    queryKey: GET_LIST_CONFIG_KEY,
    queryFn: ({ signal }) => getListConfigService({ signal }),
    refetchOnMount: false,
  });

  const summaryFields = useMemo(() => getSummaryFields(configData?.data), [configData]);
  const summaryFieldsByPath = useMemo(() => new Map(summaryFields.map(field => [field.fieldPath, field])), [summaryFields]);

  const resolveField = useCallback((path: string) => resolveSummaryField(path, summaryFieldsByPath, {
    month: t('dashboard.builder.granularity.month'),
    year: t('dashboard.builder.granularity.year'),
  }), [summaryFieldsByPath, t]);

  const [groupBy, setGroupBy] = useState<string[]>(() => parseGroupByParam(searchParams.get('group_by')));
  const [filterRows, setFilterRows] = useState<SummaryFilterRow[]>(() => parseFiltersParam(searchParams.get('filters')));
  const [chartTypeChoice, setChartTypeChoice] = useState<ChartType>('bar');
  const [percent, setPercent] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportRequest, setReportRequest] = useState<DashboardReportRequest | null>(null);

  const groupFields = useMemo(() => groupBy.flatMap(path => resolveField(path) ?? []), [groupBy, resolveField]);

  const resolvedFilterRows = useMemo(() => filterRows.map(row => ({ row, field: row.path ? resolveField(row.path) : null })), [filterRows, resolveField]);

  const activeFilters = useMemo(
    () => resolvedFilterRows.filter((item): item is { row: SummaryFilterRow; field: SummaryField } => !!item.field && item.row.values.length > 0),
    [resolvedFilterRows],
  );

  const query = useMemo((): GetListRecordsSummaryServiceQuery => ({
    group_by: groupFields.map(field => field.path),
    filters: activeFilters.map(({ row }) => ({ path: row.path, values: row.values })),
  }), [groupFields, activeFilters]);

  const { data: summaryData, isFetching: summaryIsFetching, isPreviousData: summaryIsPreviousData } = useQuery({
    queryKey: GET_LIST_RECORDS_SUMMARY_KEY(query),
    queryFn: ({ signal }) => getListRecordsSummaryService({ signal, query }),
    keepPreviousData: true,
  });

  const summary = summaryData?.data;

  const [resultFields, setResultFields] = useState(groupFields);
  if (summary && !summaryIsPreviousData && resultFields !== groupFields) setResultFields(groupFields);

  const chartType = resolveChartType(chartTypeChoice, resultFields.length);
  const hasData = !!summary && summary.total > 0 && resultFields.length > 0;

  const labels = useMemo((): SummaryLabels => ({
    emptyValue: t('dashboard.chart.emptyValue'),
    others: t('dashboard.chart.others'),
    count: t('dashboard.table.total'),
    locale: i18n.language,
  }), [t, i18n.language]);

  const dateFilterFields = useMemo(
    () => [...new Map(resolvedFilterRows.flatMap(({ field }) => field?.date ? [[field.path, field] as const] : [])).values()],
    [resolvedFilterRows],
  );

  const dateValuesQueries = useQueries({
    queries: dateFilterFields.map((field) => {
      const dateValuesQuery = { group_by: [field.path] };

      return {
        queryKey: GET_LIST_RECORDS_SUMMARY_KEY(dateValuesQuery),
        queryFn: ({ signal }: { signal?: AbortSignal }) => getListRecordsSummaryService({ signal, query: dateValuesQuery }),
      };
    }),
  });

  const filterOptions = useMemo(() => Object.fromEntries([
    ...summaryFields.filter(field => !field.date).map(field => [field.path, field.items.map(item => ({ value: item.label, label: item.label }))]),
    ...dateFilterFields.map((field, index) => {
      const dateValues = dateValuesQueries[index]?.data?.data.groups.flatMap(group => group.values[0] || []) ?? [];

      return [field.path, [...dateValues].sort().reverse().map(value => ({ value, label: formatSummaryValue(field, value, labels) }))];
    }),
  ]), [summaryFields, dateFilterFields, dateValuesQueries, labels]);

  const crossTable = useMemo(() => summary && resultFields.length > 0 ? buildCrossTable(summary, resultFields, labels) : null, [summary, resultFields, labels]);
  const highlights = useMemo(() => summary && resultFields.length > 0 ? getSummaryHighlights(summary, resultFields, labels) : [], [summary, resultFields, labels]);
  const distinct = useMemo(
    () => summary ? getDistinctValueCounts(summary, resultFields).map(({ field, count }) => ({ label: field.label, count })) : [],
    [summary, resultFields],
  );

  const chartTitle = useMemo(() => {
    if (resultFields.length === 0) return t('dashboard.chart.title');

    return t('dashboard.chart.titleBy', { fields: formatFieldList(resultFields, i18n.language) });
  }, [resultFields, t, i18n.language]);

  const reportContent = useMemo((): DashboardReportContent | null => summary && crossTable && hasData
    ? {
      summary,
      fields: resultFields,
      labels,
      filters: activeFilters.map(({ row, field }) => ({ label: field.label, values: row.values.map(value => formatSummaryValue(field, value, labels)) })),
      distinct,
      highlights,
      crossTable,
      chartType,
      percent,
    }
    : null, [summary, crossTable, hasData, resultFields, labels, activeFilters, distinct, highlights, chartType, percent]);

  const generateListRecordsReportLogicData = useGenerateListRecordsReportLogicData({
    content: reportContent,
    author,
    onPrint: setReportRequest,
    onSuccess: () => setReportOpen(false),
  });

  const clearReportRequest = useCallback(() => setReportRequest(null), []);

  function updateQueryParams(nextGroupBy: string[], nextFilterRows: SummaryFilterRow[]) {
    const params = new URLSearchParams();

    if (nextGroupBy.length > 0) params.set('group_by', nextGroupBy.join(','));

    const activeNextFilters = Object.fromEntries(nextFilterRows.filter(row => row.path && row.values.length > 0).map(row => [row.path, row.values]));

    if (Object.keys(activeNextFilters).length > 0) params.set('filters', JSON.stringify(activeNextFilters));

    const queryString = params.toString();

    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }

  function changeGroupBy(nextGroupBy: string[]) {
    setGroupBy(nextGroupBy);
    updateQueryParams(nextGroupBy, filterRows);
  }

  function changeFilterRows(nextFilterRows: SummaryFilterRow[]) {
    setFilterRows(nextFilterRows);
    updateQueryParams(groupBy, nextFilterRows);
  }

  function openReport() {
    generateListRecordsReportLogicData.generateListRecordsReportReset();
    setReportOpen(true);
  }

  return (
    <main className="flex flex-col flex-1 gap-5 px-4 py-4 sm:px-5 sm:py-6 lg:px-6 lg:py-8">
      <PageHeader
        eyebrow={t('nav.analyticsSection')}
        title={t('dashboard.page.title')}
        subtitle={t('dashboard.page.subtitle')}
        actions={(
          <FormButton
            leftIcon="lucide:file-text"
            disabled={!reportContent}
            onClick={openReport}
          >
            {t('dashboard.report.open')}
          </FormButton>
        )}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
        <AnalysisPanel
          fields={summaryFields}
          groupFields={groupFields}
          onGroupByChange={changeGroupBy}
          filterRows={resolvedFilterRows}
          filterOptions={filterOptions}
          onFilterRowsChange={changeFilterRows}
          activeFilterCount={activeFilters.length}
        />

        <div className="flex flex-col gap-5 min-w-0">
          <UtilsCard
            noPadding
            className="grid grid-cols-2 divide-gray-100 sm:flex sm:divide-x dark:divide-neutral-800"
          >
            <KpiTile
              label={t('dashboard.total')}
              value={summary?.total}
              emphasis
            />

            <UtilsFor
              each={distinct}
              eachKey={({ item }) => item.label}
            >
              {({ item }) => (
                <KpiTile
                  label={item.label}
                  value={item.count}
                />
              )}
            </UtilsFor>
          </UtilsCard>

          <UtilsCard
            noPadding
            className={cn('flex flex-col transition-opacity', summaryIsFetching && 'opacity-70')}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-gray-100 dark:border-neutral-800">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {chartTitle}
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <FormSegmentedControl
                  size="xs"
                  value={percent ? 'percent' : 'count'}
                  onChange={value => setPercent(value === 'percent')}
                  data={[
                    { value: 'count', label: t('dashboard.chart.modes.count') },
                    { value: 'percent', label: t('dashboard.chart.modes.percent') },
                  ]}
                />

                <FormSegmentedControl
                  size="xs"
                  value={chartType}
                  onChange={value => setChartTypeChoice(value as ChartType)}
                  data={CHART_TYPES.map(item => ({
                    value: item.value,
                    disabled: resultFields.length < item.minFields,
                    label: (
                      <span
                        title={t(item.labelKey)}
                        className="flex items-center gap-1.5"
                      >
                        <Icon
                          icon={item.icon}
                          className="w-3.5 h-3.5"
                        />

                        <span className="hidden xl:inline">
                          {t(item.labelKey)}
                        </span>
                      </span>
                    ),
                  }))}
                />
              </div>
            </div>

            <div className="p-5">
              <UtilsIf
                cases={[
                  {
                    condition: !summary,
                    content: () => (
                      <div className="flex items-center justify-center py-16">
                        <Icon
                          icon="svg-spinners:bars-scale-fade"
                          className="w-8 h-8 text-primary-600 dark:text-primary-400"
                        />
                      </div>
                    ),
                  },
                  {
                    condition: resultFields.length === 0,
                    content: () => (
                      <EmptyState
                        icon="lucide:layers"
                        text={t('dashboard.chart.empty')}
                      />
                    ),
                  },
                  {
                    condition: summary?.total === 0,
                    content: () => (
                      <EmptyState
                        icon="lucide:filter-x"
                        text={t('dashboard.chart.noData')}
                      />
                    ),
                  },
                  {
                    content: () => (
                      <SummaryChart
                        summary={summary!}
                        fields={resultFields}
                        labels={labels}
                        chartType={chartType}
                        percent={percent}
                      />
                    ),
                  },
                ]}
              />
            </div>
          </UtilsCard>

          <UtilsIf condition={hasData && !!crossTable}>
            {() => (
              <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_20rem] [&>*]:min-w-0">
                <SummaryCrossTable
                  table={crossTable!}
                  loading={summaryIsFetching}
                  percent={percent}
                />

                <UtilsCard
                  noPadding
                  className="flex flex-col"
                >
                  <h2 className="px-5 py-3 text-sm font-semibold text-gray-900 border-b border-gray-100 dark:text-gray-100 dark:border-neutral-800">
                    {t('dashboard.highlights.title')}
                  </h2>

                  <ol className="flex flex-col py-1">
                    <UtilsFor
                      each={highlights}
                      eachKey={({ item }) => item.key}
                    >
                      {({ item, index }) => (
                        <li className="flex flex-col gap-1.5 px-5 py-2.5">
                          <div className="flex items-baseline gap-3">
                            <span className="w-4 font-mono text-[11px] text-gray-400 dark:text-gray-500">
                              {index + 1}
                            </span>

                            <span className="flex-1 min-w-0 text-[13px] text-gray-800 dark:text-gray-200">
                              {item.labels.join(' · ')}
                            </span>

                            <span className="text-[13px] font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                              {percent ? formatShare(item.share) : item.count}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 pl-7">
                            <div className="flex-1 h-1 rounded-full bg-gray-100 dark:bg-neutral-800">
                              <div
                                className="h-full rounded-full bg-primary-500"
                                style={{ width: `${item.share * 100}%` }}
                              />
                            </div>

                            <span className="min-w-8 text-right text-[11px] tabular-nums text-gray-500 dark:text-gray-400">
                              {percent ? item.count : formatShare(item.share)}
                            </span>
                          </div>
                        </li>
                      )}
                    </UtilsFor>
                  </ol>
                </UtilsCard>
              </div>
            )}
          </UtilsIf>
        </div>
      </div>

      <Modal
        opened={reportOpen}
        onClose={() => setReportOpen(false)}
        title={t('dashboard.report.modalTitle')}
        size="md"
        centered
      >
        <GenerateListRecordsReportLogicComponent
          logicData={generateListRecordsReportLogicData}
          onCancel={() => setReportOpen(false)}
        />
      </Modal>

      <UtilsIf condition={!!reportRequest && !!reportContent}>
        {() => (
          <ReportDocument
            content={reportContent!}
            request={reportRequest!}
            author={author}
            onDone={clearReportRequest}
          />
        )}
      </UtilsIf>
    </main>
  );
}

function KpiTile({ label, value, emphasis }: { label: string; value: number | undefined; emphasis?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 min-w-0 px-5 py-3.5 sm:flex-1 sm:max-w-56">
      <span className="text-xs text-gray-500 truncate dark:text-gray-400">
        {label}
      </span>

      <span className={cn('font-semibold tabular-nums text-gray-900 dark:text-gray-50', emphasis ? 'text-3xl' : 'text-2xl')}>
        {value ?? '—'}
      </span>
    </div>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
      <Icon
        icon={icon}
        className="w-6 h-6 text-gray-300 dark:text-neutral-600"
      />

      <p className="max-w-xs text-sm text-gray-500 dark:text-gray-400">
        {text}
      </p>
    </div>
  );
}
