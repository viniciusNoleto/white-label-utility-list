import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import type { ListConfig } from '@/src/resources/list-config/models/ListConfig';
import type { IInternalListItem } from '@/src/resources/internal-list/models/InternalList';
import type { ListRecordsSummary } from '@/src/resources/list-record/models/ListRecordsSummary';

export type SummaryField = {
  path: string;
  label: string;
  items: IInternalListItem[];
};

export type ChartSeries = {
  key: string;
  label: string;
  color: string;
};

export type ChartSegment = {
  series: ChartSeries;
  count: number;
};

export type ChartCategory = {
  value: string;
  label: string;
  total: number;
  segments: ChartSegment[];
};

export type ChartFacet = {
  value: string;
  label: string;
  total: number;
  categories: ChartCategory[];
};

export type ChartModel = {
  series: ChartSeries[];
  facets: ChartFacet[];
  maxTotal: number;
};

export type CrossTable = {
  rowFields: SummaryField[];
  columnValues: { value: string; label: string }[];
  rows: { key: string; values: string[]; labels: string[]; counts: Record<string, number>; total: number }[];
  columnTotals: Record<string, number>;
  total: number;
};

const CATEGORICAL_SLOTS = 8;
const OTHERS_KEY = '\u0000others';
const SINGLE_SERIES_KEY = '\u0000count';

export const EMPTY_SERIES_COLOR = 'var(--viz-empty)';
const OTHERS_SERIES_COLOR = 'var(--viz-others)';

export type SummaryLabels = { emptyValue: string; others: string; count: string };

export function getSummaryFields(config: ListConfig | undefined): SummaryField[] {
  if (!config) return [];

  const listsById = new Map(config.internal_lists.map(list => [list.id, list]));
  const objectsById = new Map(config.objects.map(object => [object.id, object]));
  const itemsOf = (listId: number | null) => [...(listId ? listsById.get(listId)?.items ?? [] : [])].sort((a, b) => a.position - b.position);

  return [...config.fields]
    .sort((a, b) => a.position - b.position)
    .flatMap((field): SummaryField[] => {
      if (field.type === EListFieldType.SELECT) return [{ path: field.key, label: field.label, items: itemsOf(field.internal_list_id) }];
      if (field.type !== EListFieldType.OBJECT || !field.object_id) return [];

      return [...(objectsById.get(field.object_id)?.fields ?? [])]
        .sort((a, b) => a.position - b.position)
        .filter(sub => sub.type === EListFieldType.SELECT)
        .map(sub => ({ path: `${field.key}.${sub.key}`, label: `${field.label} › ${sub.label}`, items: itemsOf(sub.internal_list_id) }));
    });
}

// O segundo campo vira as cores: o de menos valores mantém o gráfico legível.
export function getDefaultGroupBy(fields: SummaryField[]) {
  const [first, ...rest] = fields;
  if (!first) return [];

  const colors = [...rest].sort((a, b) => a.items.length - b.items.length)[0];
  return colors ? [first.path, colors.path] : [first.path];
}

function valueLabel(value: string, labels: SummaryLabels) {
  return value === '' ? labels.emptyValue : value;
}

function itemPosition(field: SummaryField, value: string) {
  if (value === '') return Number.MAX_SAFE_INTEGER;

  const index = field.items.findIndex(item => item.label === value);
  return index === -1 ? field.items.length : index;
}

function sortByItemPosition(field: SummaryField, values: string[]) {
  return [...values].sort((a, b) => itemPosition(field, a) - itemPosition(field, b) || a.localeCompare(b));
}

function getSeriesColors(field: SummaryField, filledValues: string[], countsByValue: Map<string, number>): Map<string, string> {
  if (field.items.length > 0 && field.items.every(item => item.color)) {
    return new Map(field.items.map(item => [item.label, `var(--mantine-color-${item.color}-6)`]));
  }

  if (field.items.length <= CATEGORICAL_SLOTS) {
    return new Map(field.items.map((item, index) => [item.label, `var(--viz-${index + 1})`]));
  }

  const colored = filledValues.length <= CATEGORICAL_SLOTS
    ? filledValues
    : [...filledValues].sort((a, b) => countsByValue.get(b)! - countsByValue.get(a)!).slice(0, CATEGORICAL_SLOTS - 1);

  return new Map(sortByItemPosition(field, colored).map((value, index) => [value, `var(--viz-${index + 1})`]));
}

// A cor segue o item (posição na lista interna), não o ranking, para um filtro não repintar os que sobram.
// Acima de 8 valores não há matiz distinguível: os 7 maiores mantêm cor e o resto vira "Outros".
function buildSeries(field: SummaryField, countsByValue: Map<string, number>, labels: SummaryLabels, fold = true) {
  const present = sortByItemPosition(field, [...countsByValue.keys()]);
  const colors = fold
    ? getSeriesColors(field, present.filter(value => value !== ''), countsByValue)
    : new Map(present.map(value => [value, 'var(--viz-1)']));

  const others: ChartSeries = { key: OTHERS_KEY, label: labels.others, color: OTHERS_SERIES_COLOR };
  const empty: ChartSeries = { key: '', label: labels.emptyValue, color: EMPTY_SERIES_COLOR };
  const seriesByValue = new Map<string, ChartSeries>();

  for (const value of present) {
    const color = colors.get(value);
    seriesByValue.set(value, value === '' ? empty : color ? { key: value, label: value, color } : others);
  }

  const series = [...new Set(seriesByValue.values())].sort((a, b) => Number(a === empty) - Number(b === empty) || Number(a === others) - Number(b === others));

  return { series, seriesByValue };
}

export function buildChartModel(summary: ListRecordsSummary, fields: SummaryField[], labels: SummaryLabels, { foldSeries = true } = {}): ChartModel {
  const size = fields.length;
  const facetIndex = size === 3 ? 0 : null;
  const categoryIndex = size === 1 ? 0 : size - 2;
  const seriesIndex = size >= 2 ? size - 1 : null;

  const seriesCounts = new Map<string, number>();
  if (seriesIndex !== null) {
    for (const group of summary.groups) {
      const value = group.values[seriesIndex] ?? '';
      seriesCounts.set(value, (seriesCounts.get(value) ?? 0) + group.count);
    }
  }

  const singleSeries: ChartSeries = { key: SINGLE_SERIES_KEY, label: labels.count, color: 'var(--viz-1)' };
  const { series, seriesByValue } = seriesIndex !== null
    ? buildSeries(fields[seriesIndex], seriesCounts, labels, foldSeries)
    : { series: [singleSeries], seriesByValue: new Map<string, ChartSeries>() };

  const facets = new Map<string, Map<string, Map<ChartSeries, number>>>();

  for (const group of summary.groups) {
    const facetValue = facetIndex !== null ? group.values[facetIndex] ?? '' : '';
    const categoryValue = group.values[categoryIndex] ?? '';
    const entry = seriesIndex !== null ? seriesByValue.get(group.values[seriesIndex] ?? '')! : singleSeries;

    if (!facets.has(facetValue)) facets.set(facetValue, new Map());
    const categories = facets.get(facetValue)!;

    if (!categories.has(categoryValue)) categories.set(categoryValue, new Map());
    const segments = categories.get(categoryValue)!;

    segments.set(entry, (segments.get(entry) ?? 0) + group.count);
  }

  const chartFacets = [...facets.entries()].map(([facetValue, categories]): ChartFacet => {
    const chartCategories = [...categories.entries()]
      .map(([categoryValue, segments]): ChartCategory => ({
        value: categoryValue,
        label: valueLabel(categoryValue, labels),
        total: [...segments.values()].reduce((sum, count) => sum + count, 0),
        segments: series.filter(entry => segments.has(entry)).map(entry => ({ series: entry, count: segments.get(entry)! })),
      }))
      .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));

    return {
      value: facetValue,
      label: valueLabel(facetValue, labels),
      total: chartCategories.reduce((sum, category) => sum + category.total, 0),
      categories: chartCategories,
    };
  }).sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));

  const maxTotal = Math.max(0, ...chartFacets.flatMap(facet => facet.categories.map(category => category.total)));

  return { series: seriesIndex !== null ? series : [], facets: chartFacets, maxTotal };
}

export function buildCrossTable(summary: ListRecordsSummary, fields: SummaryField[], labels: SummaryLabels): CrossTable {
  const columnIndex = fields.length >= 2 ? fields.length - 1 : null;
  const rowFields = columnIndex !== null ? fields.slice(0, columnIndex) : fields;
  const columnField = columnIndex !== null ? fields[columnIndex] : null;

  const columnValues = columnField
    ? sortByItemPosition(columnField, [...new Set(summary.groups.map(group => group.values[columnIndex!] ?? ''))])
      .map(value => ({ value, label: valueLabel(value, labels) }))
    : [];

  const rowsByKey = new Map<string, CrossTable['rows'][number]>();
  const columnTotals: Record<string, number> = {};

  for (const group of summary.groups) {
    const values = group.values.slice(0, rowFields.length);
    const key = JSON.stringify(values);

    if (!rowsByKey.has(key)) {
      rowsByKey.set(key, { key, values, labels: values.map(value => valueLabel(value, labels)), counts: {}, total: 0 });
    }

    const row = rowsByKey.get(key)!;
    row.total += group.count;

    if (columnIndex !== null) {
      const columnValue = group.values[columnIndex] ?? '';
      row.counts[columnValue] = (row.counts[columnValue] ?? 0) + group.count;
      columnTotals[columnValue] = (columnTotals[columnValue] ?? 0) + group.count;
    }
  }

  const rows = [...rowsByKey.values()].sort((a, b) => {
    for (const [index, field] of rowFields.entries()) {
      const diff = itemPosition(field, a.values[index]) - itemPosition(field, b.values[index]) || a.values[index].localeCompare(b.values[index]);
      if (diff !== 0) return diff;
    }

    return 0;
  });

  return { rowFields, columnValues, rows, columnTotals, total: summary.total };
}

export type DonutFacet = {
  value: string;
  label: string;
  total: number;
  slices: ChartSegment[];
};

export type DonutModel = {
  series: ChartSeries[];
  facets: DonutFacet[];
};

export function buildDonutModel(summary: ListRecordsSummary, fields: SummaryField[], labels: SummaryLabels): DonutModel {
  const sliceIndex = fields.length - 1;
  const facetIndex = fields.length >= 2 ? 0 : null;

  const sliceCounts = new Map<string, number>();
  for (const group of summary.groups) {
    const value = group.values[sliceIndex] ?? '';
    sliceCounts.set(value, (sliceCounts.get(value) ?? 0) + group.count);
  }

  const { series, seriesByValue } = buildSeries(fields[sliceIndex], sliceCounts, labels);
  const facets = new Map<string, Map<ChartSeries, number>>();

  for (const group of summary.groups) {
    const facetValue = facetIndex !== null ? group.values[facetIndex] ?? '' : '';
    const entry = seriesByValue.get(group.values[sliceIndex] ?? '')!;

    if (!facets.has(facetValue)) facets.set(facetValue, new Map());
    const slices = facets.get(facetValue)!;

    slices.set(entry, (slices.get(entry) ?? 0) + group.count);
  }

  const donutFacets = [...facets.entries()].map(([facetValue, slices]): DonutFacet => ({
    value: facetValue,
    label: valueLabel(facetValue, labels),
    total: [...slices.values()].reduce((sum, count) => sum + count, 0),
    slices: series.filter(entry => slices.has(entry)).map(entry => ({ series: entry, count: slices.get(entry)! })),
  })).sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));

  return { series, facets: donutFacets };
}

export type SummaryHighlight = {
  key: string;
  labels: string[];
  count: number;
  share: number;
};

export function getSummaryHighlights(summary: ListRecordsSummary, labels: SummaryLabels, limit = 5): SummaryHighlight[] {
  if (summary.total === 0) return [];

  return summary.groups.slice(0, limit).map(group => ({
    key: JSON.stringify(group.values),
    labels: group.values.map(value => valueLabel(value, labels)),
    count: group.count,
    share: group.count / summary.total,
  }));
}

export function getDistinctValueCounts(summary: ListRecordsSummary, fields: SummaryField[]) {
  return fields.map((field, index) => ({
    field,
    count: new Set(summary.groups.map(group => group.values[index] ?? '')).size,
  }));
}

export function shareOf(count: number, total: number) {
  return total > 0 ? count / total : 0;
}

export function formatShare(share: number) {
  if (share > 0 && share < 0.005) return '<1%';

  return `${Math.round(share * 100)}%`;
}
