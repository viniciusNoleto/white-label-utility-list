import 'server-only';

export type ListRecordsFilter = {
  column_id: number;
  path: string | null;
  value: string;
};

const FILTER_PATH_PATTERN = /^[a-z0-9_]{1,100}(\.[a-z0-9_]{1,100})?$/;

const MAX_FILTERS = 20;
const MAX_FILTER_VALUE_LENGTH = 200;

export function parseListRecordsFilters(searchParams: URLSearchParams): ListRecordsFilter[] {
  try {
    const parsed = JSON.parse(searchParams.get('filters') ?? '[]');

    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(filter => ({
        column_id: Number(filter?.column_id),
        path: typeof filter?.path === 'string' && FILTER_PATH_PATTERN.test(filter.path) ? filter.path : null,
        value: filter?.value,
      }))
      .filter((filter): filter is ListRecordsFilter =>
        Number.isInteger(filter.column_id)
        && filter.column_id > 0
        && typeof filter.value === 'string'
        && filter.value.trim() !== '')
      .slice(0, MAX_FILTERS)
      .map(filter => ({ ...filter, value: filter.value.trim().slice(0, MAX_FILTER_VALUE_LENGTH) }));
  } catch {
    return [];
  }
}

export function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, char => `\\${char}`);
}
