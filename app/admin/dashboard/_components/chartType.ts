export type ChartType = 'bar' | 'column' | 'donut' | 'heatmap';

export const CHART_TYPES: { value: ChartType; icon: string; labelKey: string; minFields: number }[] = [
  { value: 'bar', icon: 'lucide:chart-bar-stacked', labelKey: 'dashboard.chartTypes.bar', minFields: 1 },
  { value: 'column', icon: 'lucide:chart-column-stacked', labelKey: 'dashboard.chartTypes.column', minFields: 1 },
  { value: 'donut', icon: 'lucide:chart-pie', labelKey: 'dashboard.chartTypes.donut', minFields: 1 },
  { value: 'heatmap', icon: 'lucide:grid-3x3', labelKey: 'dashboard.chartTypes.heatmap', minFields: 2 },
];

export function resolveChartType(chartType: ChartType, fieldCount: number): ChartType {
  const option = CHART_TYPES.find(item => item.value === chartType);
  return option && fieldCount >= option.minFields ? chartType : 'bar';
}
