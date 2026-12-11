import { describe, expect, it } from 'vitest';
import { ListRecordsSummary } from '@/src/resources/list-record/models/ListRecordsSummary';
import { buildChartModel, buildCrossTable, buildDonutModel, formatShare, getDefaultGroupBy, shareOf, type SummaryField } from '@/src/app/admin/dashboard/_components/summaryModel';

const labels = { emptyValue: 'Sem valor', others: 'Outros', count: 'Total' };

const item = (label: string, position: number, color: string | null = null) => ({ id: position, list_id: 1, label, position, color }) as SummaryField['items'][number];

const owner: SummaryField = { path: 'owner', label: 'Owner', items: [item('Ana', 0), item('Bia', 1)] };
const status: SummaryField = { path: 'status', label: 'Status', items: [item('Open', 0, 'green'), item('Closed', 1, 'red')] };
const city: SummaryField = { path: 'p.city', label: 'City', items: Array.from({ length: 10 }, (_, index) => item(`C${index}`, index)) };

const summary = (groups: [string[], number][]) => new ListRecordsSummary({
  total: groups.reduce((sum, [, count]) => sum + count, 0),
  groups: groups.map(([values, count]) => ({ values, count })),
});

describe('dashboard summary model', () => {
  it('uses the colors configured on the list items and puts empty values last', () => {
    const model = buildChartModel(summary([[['Ana', 'Closed'], 2], [['Ana', 'Open'], 3], [['Bia', ''], 1]]), [owner, status], labels);

    expect(model.series.map(series => [series.label, series.color])).toEqual([
      ['Open', 'var(--mantine-color-green-6)'],
      ['Closed', 'var(--mantine-color-red-6)'],
      ['Sem valor', 'var(--viz-empty)'],
    ]);
    expect(model.facets[0].categories.map(category => [category.label, category.total])).toEqual([['Ana', 5], ['Bia', 1]]);
    expect(model.maxTotal).toBe(5);
  });

  it('folds past 8 colored values into "Outros", but not on the heatmap', () => {
    const groups = city.items.map((cityItem, index): [string[], number] => [['Ana', cityItem.label], 10 - index]);

    const folded = buildChartModel(summary(groups), [owner, city], labels);
    expect(folded.series).toHaveLength(8);
    expect(folded.series.at(-1)!.label).toBe('Outros');
    expect(folded.facets[0].categories[0].segments.at(-1)!.count).toBe(3 + 2 + 1);

    expect(buildChartModel(summary(groups), [owner, city], labels, { foldSeries: false }).series).toHaveLength(10);
  });

  it('splits a chart per value of the first field when grouping by 3 fields', () => {
    const model = buildChartModel(summary([[['Ana', 'C1', 'Open'], 2], [['Bia', 'C1', 'Closed'], 4]]), [owner, city, status], labels);

    expect(model.facets.map(facet => [facet.label, facet.total])).toEqual([['Bia', 4], ['Ana', 2]]);
  });

  it('builds the cross table with the last field as columns and totals', () => {
    const table = buildCrossTable(summary([[['Bia', 'Open'], 1], [['Ana', 'Open'], 3], [['Ana', 'Closed'], 2]]), [owner, status], labels);

    expect(table.columnValues.map(column => column.label)).toEqual(['Open', 'Closed']);
    expect(table.rows.map(row => [row.labels, row.counts, row.total])).toEqual([
      [['Ana'], { Open: 3, Closed: 2 }, 5],
      [['Bia'], { Open: 1 }, 1],
    ]);
    expect(table.columnTotals).toEqual({ Open: 4, Closed: 2 });
  });

  it('builds one donut per value of the first field, sliced by the last one', () => {
    const donut = buildDonutModel(summary([[['Ana', 'C1', 'Open'], 2], [['Ana', 'C2', 'Open'], 1], [['Ana', 'C2', 'Closed'], 1]]), [owner, city, status], labels);

    expect(donut.facets).toHaveLength(1);
    expect(donut.facets[0].slices.map(slice => [slice.series.label, slice.count])).toEqual([['Open', 3], ['Closed', 1]]);
  });

  it('defaults to the first field plus the one with the fewest values as colors', () => {
    expect(getDefaultGroupBy([owner, city, status])).toEqual(['owner', 'status']);
    expect(getDefaultGroupBy([])).toEqual([]);
  });

  it('formats shares without dividing by zero or hiding tiny values as 0%', () => {
    expect(shareOf(1, 0)).toBe(0);
    expect(formatShare(shareOf(1, 4))).toBe('25%');
    expect(formatShare(shareOf(1, 1000))).toBe('<1%');
    expect(formatShare(0)).toBe('0%');
  });
});
