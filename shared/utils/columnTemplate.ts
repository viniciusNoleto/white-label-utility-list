export const MAX_COLUMN_TEMPLATE_LENGTH = 500;

export type ColumnRef = {
  path: string;
  field_key: string;
  sub_path: string | null;
};

type ColumnTarget = {
  field_key: string | null;
  sub_path: string | null;
  template: string | null;
};

const TEMPLATE_REF_PATTERN = /\{\s*([a-z0-9_]+)(?:\.([a-z0-9_]+))?\s*\}/g;

function toRef(field_key: string, sub_path: string | null): ColumnRef {
  return { path: sub_path ? `${field_key}.${sub_path}` : field_key, field_key, sub_path };
}

export function parseColumnTemplate(template: string): ColumnRef[] {
  const refs = new Map<string, ColumnRef>();

  for (const [, fieldKey, subPath] of template.matchAll(TEMPLATE_REF_PATTERN)) {
    const ref = toRef(fieldKey, subPath ?? null);
    refs.set(ref.path, ref);
  }

  return [...refs.values()];
}

export function getColumnRefs(column: ColumnTarget): ColumnRef[] {
  if (column.template) return parseColumnTemplate(column.template);
  if (column.field_key) return [toRef(column.field_key, column.sub_path)];

  return [];
}

export function getColumnRefRawValue(values: Record<string, any>, ref: ColumnRef) {
  const value = values?.[ref.field_key];

  return ref.sub_path ? value?.[ref.sub_path] : value;
}

export function renderColumnTemplate(template: string, resolve: (ref: ColumnRef) => string) {
  let hasValue = false;

  const rendered = template.replace(TEMPLATE_REF_PATTERN, (_match, fieldKey: string, subPath: string | undefined) => {
    const text = resolve(toRef(fieldKey, subPath ?? null));
    if (text) hasValue = true;

    return text;
  });

  return hasValue ? rendered : '';
}

export type ColumnTemplateSegment = {
  text: string;
  start: number;
  end: number;
  ref: ColumnRef | null;
};

export function splitColumnTemplate(template: string): ColumnTemplateSegment[] {
  const segments: ColumnTemplateSegment[] = [];
  let cursor = 0;

  for (const match of template.matchAll(TEMPLATE_REF_PATTERN)) {
    const start = match.index;
    const end = start + match[0].length;

    if (start > cursor) segments.push({ text: template.slice(cursor, start), start: cursor, end: start, ref: null });
    segments.push({ text: match[0], start, end, ref: toRef(match[1], match[2] ?? null) });
    cursor = end;
  }

  if (cursor < template.length) segments.push({ text: template.slice(cursor), start: cursor, end: template.length, ref: null });

  return segments;
}

export function getColumnTemplateEraseRange(
  template: string,
  selectionStart: number,
  selectionEnd: number,
  direction: 'backward' | 'forward',
): { start: number, end: number } | null {
  const refs = splitColumnTemplate(template).filter(segment => segment.ref);

  if (selectionStart === selectionEnd) {
    const ref = refs.find(({ start, end }) => direction === 'backward'
      ? start < selectionStart && selectionStart <= end
      : start <= selectionStart && selectionStart < end);

    return ref ? { start: ref.start, end: ref.end } : null;
  }

  const start = refs.find(ref => ref.start < selectionStart && selectionStart < ref.end)?.start ?? selectionStart;
  const end = refs.find(ref => ref.start < selectionEnd && selectionEnd < ref.end)?.end ?? selectionEnd;

  return start === selectionStart && end === selectionEnd ? null : { start, end };
}
