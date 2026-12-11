import 'server-only';

export type ListRecordsSummaryFilter = {
  path: string;
  values: string[];
};

export type ListRecordsSummaryQuery = {
  groupBy: string[];
  filters: ListRecordsSummaryFilter[];
};

const SUMMARY_PATH_PATTERN = /^[a-z0-9_]{1,100}(\.[a-z0-9_]{1,100})?(:(month|year))?$/;

export const MAX_SUMMARY_GROUP_BY = 3;
const MAX_SUMMARY_FILTERS = 20;
const MAX_SUMMARY_FILTER_VALUES = 100;
const MAX_SUMMARY_FILTER_VALUE_LENGTH = 200;

function parseJsonArray(raw: string | null): unknown[] {
  try {
    const parsed = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isSummaryPath(value: unknown): value is string {
  return typeof value === 'string' && SUMMARY_PATH_PATTERN.test(value);
}

export function parseListRecordsSummaryQuery(searchParams: URLSearchParams): ListRecordsSummaryQuery | null {
  const rawGroupBy = parseJsonArray(searchParams.get('group_by'));
  if (rawGroupBy.length > MAX_SUMMARY_GROUP_BY || !rawGroupBy.every(isSummaryPath)) return null;

  const groupBy = [...new Set(rawGroupBy)];
  if (groupBy.length !== rawGroupBy.length) return null;

  const filters = parseJsonArray(searchParams.get('filters'))
    .slice(0, MAX_SUMMARY_FILTERS)
    .map((filter: any) => ({
      path: filter?.path,
      values: Array.isArray(filter?.values)
        ? filter.values
          .filter((value: unknown): value is string => typeof value === 'string')
          .slice(0, MAX_SUMMARY_FILTER_VALUES)
          .map((value: string) => value.trim().slice(0, MAX_SUMMARY_FILTER_VALUE_LENGTH))
        : [],
    }))
    .filter((filter): filter is ListRecordsSummaryFilter => isSummaryPath(filter.path) && filter.values.length > 0);

  return { groupBy, filters };
}
