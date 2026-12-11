'use client';

import { useMemo } from 'react';
import { Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import { cn } from '@/src/libs/utils';
import type { ListRecordsSummary } from '@/src/resources/list-record/models/ListRecordsSummary';
import {
  buildChartModel,
  buildDonutModel,
  formatShare,
  shareOf,
  type ChartCategory,
  type ChartFacet,
  type ChartSegment,
  type ChartSeries,
  type DonutFacet,
  type SummaryField,
  type SummaryLabels,
} from './summaryModel';
import type { ChartType } from './chartType';

const HEATMAP_RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
const HEATMAP_LIGHT_TEXT_FROM = 3;

const DONUT_SIZE = 148;
const DONUT_THICKNESS = 18;
const DONUT_GAP = 2;

const MIN_INLINE_SHARE = 0.12;

type SummaryChartProps = {
  summary: ListRecordsSummary;
  fields: SummaryField[];
  labels: SummaryLabels;
  chartType: ChartType;
  percent: boolean;
  compact?: boolean;
};

export function SummaryChart({ summary, fields, labels, chartType, percent, compact }: SummaryChartProps) {
  const chartModel = useMemo(() => buildChartModel(summary, fields, labels, { foldSeries: chartType !== 'heatmap' }), [summary, fields, labels, chartType]);
  const donutModel = useMemo(() => chartType === 'donut' ? buildDonutModel(summary, fields, labels) : null, [chartType, summary, fields, labels]);

  const facetLabel = chartType === 'donut'
    ? (fields.length >= 2 ? fields[0].label : null)
    : (fields.length === 3 ? fields[0].label : null);

  const legend = donutModel ? donutModel.series : chartModel.series;
  const labeled = chartModel.series.length > 0;
  const stacked = percent && labeled;

  return (
    <div className="viz-root flex flex-col gap-4">
      <UtilsIf condition={legend.length > 1 && chartType !== 'heatmap'}>
        {() => <ChartLegend series={legend} />}
      </UtilsIf>

      <UtilsIf
        cases={[
          {
            condition: !!donutModel,
            content: () => (
              <div className={cn('grid gap-3', facetLabel && 'sm:grid-cols-2', facetLabel && !compact && 'xl:grid-cols-3')}>
                <UtilsFor
                  each={donutModel!.facets}
                  eachKey={({ item }) => item.value}
                >
                  {({ item }) => (
                    <DonutBlock
                      facet={item}
                      facetLabel={facetLabel}
                      grandTotal={summary.total}
                      percent={percent}
                    />
                  )}
                </UtilsFor>
              </div>
            ),
          },
          {
            content: () => (
              <div className={cn('grid gap-3', facetLabel && chartType === 'bar' && 'lg:grid-cols-2')}>
                <UtilsFor
                  each={chartModel.facets}
                  eachKey={({ item }) => item.value}
                >
                  {({ item }) => (
                    <FacetFrame
                      facetLabel={facetLabel}
                      label={item.label}
                      total={item.total}
                      grandTotal={summary.total}
                      percent={percent}
                    >
                      {() => (
                        <UtilsIf
                          cases={[
                            {
                              condition: chartType === 'column',
                              content: () => (
                                <ColumnChart
                                  facet={item}
                                  maxTotal={chartModel.maxTotal}
                                  percent={percent}
                                  stacked={stacked}
                                  labeled={labeled}
                                />
                              ),
                            },
                            {
                              condition: chartType === 'heatmap',
                              content: () => (
                                <HeatmapChart
                                  facet={item}
                                  series={chartModel.series}
                                  percent={percent}
                                />
                              ),
                            },
                            {
                              content: () => (
                                <BarChart
                                  facet={item}
                                  maxTotal={chartModel.maxTotal}
                                  percent={percent}
                                  stacked={stacked}
                                  labeled={labeled}
                                />
                              ),
                            },
                          ]}
                        />
                      )}
                    </FacetFrame>
                  )}
                </UtilsFor>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

function ChartLegend({ series }: { series: ChartSeries[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
      <UtilsFor
        each={series}
        eachKey={({ item }) => item.key}
      >
        {({ item }) => (
          <li className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
            <span
              className="w-2.5 h-2.5 rounded-[2px] print-exact"
              style={{ background: item.color }}
            />

            {item.label}
          </li>
        )}
      </UtilsFor>
    </ul>
  );
}

function FacetFrame({ facetLabel, label, total, grandTotal, percent, children }: {
  facetLabel: string | null;
  label: string;
  total: number;
  grandTotal: number;
  percent: boolean;
  children: () => React.ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <div className={cn('flex flex-col gap-3 min-w-0 break-inside-avoid', facetLabel && 'p-4 rounded-md border border-gray-200 dark:border-neutral-800')}>
      <UtilsIf condition={!!facetLabel}>
        {() => (
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-gray-400 shrink-0 dark:text-gray-500">
                {facetLabel}
              </span>

              <span className="text-sm font-semibold text-gray-900 truncate dark:text-gray-100">
                {label}
              </span>
            </div>

            <span
              title={t('dashboard.chart.records', { count: total })}
              className="text-xs tabular-nums text-gray-500 shrink-0 dark:text-gray-400"
            >
              {percent
                ? t('dashboard.chart.shareOfTotal', { share: formatShare(shareOf(total, grandTotal)) })
                : t('dashboard.chart.records', { count: total })}
            </span>
          </div>
        )}
      </UtilsIf>

      {children()}
    </div>
  );
}

function segmentLabel(categoryLabel: string, segment: ChartSegment, total: number, recordsLabel: string, percent: boolean) {
  const share = formatShare(shareOf(segment.count, total));

  return percent
    ? `${categoryLabel} · ${segment.series.label}: ${share} (${recordsLabel})`
    : `${categoryLabel} · ${segment.series.label}: ${recordsLabel} (${share})`;
}

function categoryValue(category: ChartCategory, facetTotal: number, percent: boolean) {
  return percent ? formatShare(shareOf(category.total, facetTotal)) : String(category.total);
}

type InlineOptions = { percent: boolean; stacked: boolean; labeled: boolean; maxTotal: number };

function inlineText(segment: ChartSegment, category: ChartCategory, { percent, stacked, labeled, maxTotal }: InlineOptions) {
  const trackShare = shareOf(segment.count, stacked ? category.total : maxTotal);
  if (!labeled || trackShare < MIN_INLINE_SHARE) return undefined;

  return percent ? formatShare(shareOf(segment.count, category.total)) : String(segment.count);
}

function BarChart({ facet, maxTotal, percent, stacked, labeled }: { facet: ChartFacet; maxTotal: number; percent: boolean; stacked: boolean; labeled: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <UtilsFor
        each={facet.categories}
        eachKey={({ item }) => item.value}
      >
        {({ item }) => (
          <BarRow
            category={item}
            ratio={stacked ? 1 : shareOf(item.total, maxTotal)}
            value={categoryValue(item, facet.total, percent)}
            inline={{ percent, stacked, labeled, maxTotal }}
          />
        )}
      </UtilsFor>
    </div>
  );
}

function BarRow({ category, ratio, value, inline }: { category: ChartCategory; ratio: number; value: string; inline: InlineOptions }) {
  const { t } = useTranslation();

  return (
    <div className="group/bar grid grid-cols-[minmax(0,8rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_1fr]">
      <span
        title={category.label}
        className="text-[13px] text-gray-700 truncate dark:text-gray-300"
      >
        {category.label}
      </span>

      <div className="flex items-center gap-2 min-w-0">
        <div
          className={cn('flex gap-[2px]', inline.labeled ? 'h-5' : 'h-4')}
          style={{ width: `calc((100% - 2.5rem) * ${ratio})` }}
        >
          <UtilsFor
            each={category.segments}
            eachKey={({ item }) => item.series.key}
          >
            {({ item, index }) => (
              <Segment
                label={segmentLabel(category.label, item, category.total, t('dashboard.chart.records', { count: item.count }), inline.percent)}
                color={item.series.color}
                grow={item.count}
                text={inlineText(item, category, inline)}
                className={cn('h-full min-w-[3px]', index === category.segments.length - 1 && 'rounded-r-[4px]')}
              />
            )}
          </UtilsFor>
        </div>

        <span
          title={t('dashboard.chart.records', { count: category.total })}
          className="text-xs font-medium tabular-nums text-gray-600 shrink-0 dark:text-gray-400"
        >
          {value}
        </span>
      </div>
    </div>
  );
}

function ColumnChart({ facet, maxTotal, percent, stacked, labeled }: { facet: ChartFacet; maxTotal: number; percent: boolean; stacked: boolean; labeled: boolean }) {
  const { t } = useTranslation();

  return (
    <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1">
      <UtilsFor
        each={facet.categories}
        eachKey={({ item }) => item.value}
      >
        {({ item }) => (
          <div className="flex flex-col items-center flex-1 gap-1.5 min-w-7 max-w-14">
            <div className="flex flex-col justify-end items-center w-full h-44">
              <span
                title={t('dashboard.chart.records', { count: item.total })}
                className="pb-1 text-[11px] font-medium tabular-nums text-gray-600 dark:text-gray-400"
              >
                {categoryValue(item, facet.total, percent)}
              </span>

              <div
                className={cn('flex flex-col-reverse gap-[2px] w-full', labeled ? 'max-w-7' : 'max-w-6')}
                style={{ height: `calc((100% - 1.25rem) * ${stacked ? 1 : shareOf(item.total, maxTotal)})` }}
              >
                <UtilsFor
                  each={item.segments}
                  eachKey={({ item: segment }) => segment.series.key}
                >
                  {({ item: segment, index }) => (
                    <Segment
                      label={segmentLabel(item.label, segment, item.total, t('dashboard.chart.records', { count: segment.count }), percent)}
                      color={segment.series.color}
                      grow={segment.count}
                      text={inlineText(segment, item, { percent, stacked, labeled, maxTotal })}
                      className={cn('w-full min-h-[3px]', index === item.segments.length - 1 && 'rounded-t-[4px]')}
                    />
                  )}
                </UtilsFor>
              </div>
            </div>

            <span
              title={item.label}
              className="max-h-28 text-[11px] text-gray-600 truncate [writing-mode:vertical-rl] rotate-180 dark:text-gray-400"
            >
              {item.label}
            </span>
          </div>
        )}
      </UtilsFor>
    </div>
  );
}

function HeatmapChart({ facet, series, percent }: { facet: ChartFacet; series: ChartSeries[]; percent: boolean }) {
  const { t } = useTranslation();

  const intensity = (count: number, category: ChartCategory) => percent ? shareOf(count, category.total) : count;
  const max = Math.max(Number.EPSILON, ...facet.categories.flatMap(category => category.segments.map(segment => intensity(segment.count, category))));

  return (
    <div className="overflow-x-auto">
      <div
        className="grid gap-[2px] min-w-max text-xs"
        style={{ gridTemplateColumns: `minmax(7rem, 11rem) repeat(${series.length}, minmax(3.25rem, 1fr)) 3.5rem` }}
      >
        <span />

        <UtilsFor
          each={series}
          eachKey={({ item }) => item.key}
        >
          {({ item }) => (
            <span
              title={item.label}
              className="px-1 pb-1 text-[11px] font-medium text-center text-gray-500 truncate dark:text-gray-400"
            >
              {item.label}
            </span>
          )}
        </UtilsFor>

        <span className="px-1 pb-1 text-[11px] font-semibold text-right text-gray-500 dark:text-gray-400">
          {t('dashboard.table.total')}
        </span>

        <UtilsFor
          each={facet.categories}
          eachKey={({ item }) => item.value}
        >
          {({ item: category }) => (
            <>
              <span
                title={category.label}
                className="self-center pr-2 text-[13px] text-gray-700 truncate dark:text-gray-300"
              >
                {category.label}
              </span>

              <UtilsFor
                each={series}
                eachKey={({ item }) => item.key}
              >
                {({ item: entry }) => {
                  const count = category.segments.find(segment => segment.series === entry)?.count ?? 0;
                  const step = Math.min(HEATMAP_RAMP.length - 1, Math.floor((intensity(count, category) / max) * HEATMAP_RAMP.length));
                  const records = t('dashboard.chart.records', { count });
                  const share = formatShare(shareOf(count, category.total));

                  return (
                    <Tooltip
                      label={`${category.label} · ${entry.label}: ${percent ? `${share} (${records})` : `${records} (${share})`}`}
                      withArrow
                    >
                      <span
                        tabIndex={0}
                        className={cn(
                          'flex items-center justify-center h-8 rounded-[3px] tabular-nums print-exact transition-transform hover:scale-[1.06]',
                          count === 0 && 'bg-gray-50 text-gray-300 dark:bg-neutral-800/60 dark:text-neutral-600',
                          count > 0 && step >= HEATMAP_LIGHT_TEXT_FROM && 'text-white',
                          count > 0 && step < HEATMAP_LIGHT_TEXT_FROM && 'text-gray-900',
                        )}
                        style={count > 0 ? { background: HEATMAP_RAMP[step] } : undefined}
                      >
                        {percent ? share : count}
                      </span>
                    </Tooltip>
                  );
                }}
              </UtilsFor>

              <span
                title={t('dashboard.chart.records', { count: category.total })}
                className="self-center pr-1 text-right font-semibold tabular-nums text-gray-900 dark:text-gray-100"
              >
                {categoryValue(category, facet.total, percent)}
              </span>
            </>
          )}
        </UtilsFor>
      </div>
    </div>
  );
}

function DonutBlock({ facet, facetLabel, grandTotal, percent }: { facet: DonutFacet; facetLabel: string | null; grandTotal: number; percent: boolean }) {
  const { t } = useTranslation();

  const radius = (DONUT_SIZE - DONUT_THICKNESS) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = facet.slices.length > 1 ? DONUT_GAP : 0;

  const arcs = facet.slices.reduce<{ slice: ChartSegment; length: number; offset: number }[]>((acc, slice) => {
    const offset = acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].length : 0;
    return [...acc, { slice, length: (slice.count / facet.total) * circumference, offset }];
  }, []);

  return (
    <FacetFrame
      facetLabel={facetLabel}
      label={facet.label}
      total={facet.total}
      grandTotal={grandTotal}
      percent={percent}
    >
      {() => (
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative shrink-0">
            <svg
              width={DONUT_SIZE}
              height={DONUT_SIZE}
              viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`}
              className="-rotate-90"
              role="img"
              aria-label={facet.slices.map(({ series, count }) => `${series.label}: ${count}`).join(', ')}
            >
              <UtilsFor
                each={arcs}
                eachKey={({ item }) => item.slice.series.key}
              >
                {({ item }) => (
                  <circle
                    cx={DONUT_SIZE / 2}
                    cy={DONUT_SIZE / 2}
                    r={radius}
                    fill="none"
                    stroke={item.slice.series.color}
                    strokeWidth={DONUT_THICKNESS}
                    strokeDasharray={`${Math.max(0.5, item.length - gap)} ${circumference}`}
                    strokeDashoffset={-item.offset}
                    className="print-exact"
                  />
                )}
              </UtilsFor>
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <UtilsIf
                cases={[
                  {
                    condition: percent && !!facetLabel,
                    content: () => (
                      <>
                        <span className="text-xl font-semibold text-gray-900 dark:text-gray-50">
                          {formatShare(shareOf(facet.total, grandTotal))}
                        </span>

                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          {t('dashboard.chart.ofTotal')}
                        </span>
                      </>
                    ),
                  },
                  {
                    content: () => (
                      <>
                        <span className="text-xl font-semibold text-gray-900 dark:text-gray-50">
                          {facet.total}
                        </span>

                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          {t('dashboard.chart.recordsWord', { count: facet.total })}
                        </span>
                      </>
                    ),
                  },
                ]}
              />
            </div>
          </div>

          <ul className="flex flex-col flex-1 gap-1 min-w-40">
            <UtilsFor
              each={facet.slices}
              eachKey={({ item }) => item.series.key}
            >
              {({ item }) => (
                <li className="flex items-center gap-2 text-[13px]">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] shrink-0 print-exact"
                    style={{ background: item.series.color }}
                  />

                  <span className="flex-1 text-gray-700 truncate dark:text-gray-300">
                    {item.series.label}
                  </span>

                  <span className={cn('tabular-nums', percent ? 'text-gray-500 dark:text-gray-400' : 'font-medium text-gray-900 dark:text-gray-100')}>
                    {item.count}
                  </span>

                  <span className={cn('w-10 text-right tabular-nums', percent ? 'font-medium text-gray-900 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400')}>
                    {formatShare(shareOf(item.count, facet.total))}
                  </span>
                </li>
              )}
            </UtilsFor>
          </ul>
        </div>
      )}
    </FacetFrame>
  );
}

function Segment({ label, color, grow, text, className }: { label: string; color: string; grow: number; text?: string; className: string }) {
  return (
    <Tooltip
      label={label}
      withArrow
    >
      <span
        tabIndex={0}
        aria-label={label}
        className={cn('flex items-center justify-center overflow-hidden text-[10px] font-semibold leading-none tabular-nums text-white [text-shadow:0_0_3px_rgb(0_0_0/0.6)] outline-offset-2 print-exact transition-[filter] hover:brightness-110', className)}
        style={{ flexGrow: grow, flexBasis: 0, background: color }}
      >
        {text}
      </span>
    </Tooltip>
  );
}
