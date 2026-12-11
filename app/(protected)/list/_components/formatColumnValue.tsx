import { Badge } from '@mantine/core';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { EInternalListDisplayStyle } from '@/src/resources/internal-list/enums/InternalListDisplayStyle';
import type { IListColumn } from '@/src/resources/list-column/models/ListColumn';
import type { IListField } from '@/src/resources/list-field/models/ListField';
import type { IObjectField, ObjectModel } from '@/src/resources/object/models/Object';
import type { InternalList } from '@/src/resources/internal-list/models/InternalList';
import { applyMask } from '@/src/shared/utils/mask';
import { getColumnRefRawValue, getColumnRefs, renderColumnTemplate, type ColumnRef } from '@/src/shared/utils/columnTemplate';
import { MaskedValueCell } from './MaskedValueCell';

export function getColumnRefField(
  ref: ColumnRef,
  fieldsByKey: Record<string, IListField>,
  objectsById: Record<number, ObjectModel>,
): IListField | IObjectField | undefined {
  const field = fieldsByKey[ref.field_key];
  if (!ref.sub_path) return field;

  return objectsById[field?.object_id ?? 0]?.fields.find(objectField => objectField.key === ref.sub_path);
}

function formatPlainValue(raw: unknown, valueField: IListField | IObjectField | undefined) {
  if (raw === null || raw === undefined || raw === '') return '';

  if (valueField?.type === EListFieldType.DATE && typeof raw === 'string') {
    const [year, month, day] = raw.split('-');
    if (year && month && day) return `${day}/${month}/${year}`;
  }

  if (valueField?.type === EListFieldType.TEXT && valueField.mask && typeof raw === 'string') return applyMask(raw, valueField.mask);

  return String(raw);
}

export function formatColumnValue(
  values: Record<string, any>,
  column: IListColumn,
  fieldsByKey: Record<string, IListField>,
  internalListsById: Record<number, InternalList>,
  objectsById: Record<number, ObjectModel>,
) {
  if (column.template) {
    const text = renderColumnTemplate(column.template, ref => formatPlainValue(getColumnRefRawValue(values, ref), getColumnRefField(ref, fieldsByKey, objectsById)));

    return text || '—';
  }

  const [ref] = getColumnRefs(column);
  if (!ref) return '—';

  const valueField = getColumnRefField(ref, fieldsByKey, objectsById);
  const raw = getColumnRefRawValue(values, ref);

  if (raw === null || raw === undefined || raw === '') return '—';

  if (valueField?.type === EListFieldType.DATE) return formatPlainValue(raw, valueField);

  if (valueField?.type === EListFieldType.TEXT && valueField.mask && typeof raw === 'string') {
    const masked = applyMask(raw, valueField.mask);

    if (masked === raw) return raw;

    return (
      <MaskedValueCell
        raw={raw}
        masked={masked}
      />
    );
  }

  if (valueField?.type === EListFieldType.SELECT && valueField.internal_list_id) {
    const list = internalListsById[valueField.internal_list_id];

    if (list?.display_style === EInternalListDisplayStyle.BADGE) {
      const item = list.items.find(listItem => listItem.label === raw);

      return (
        <Badge
          color={item?.color ?? 'gray'}
          variant="light"
          radius="xl"
        >
          {String(raw)}
        </Badge>
      );
    }
  }

  if (valueField?.type === EListFieldType.LONG_TEXT) {
    return (
      <span className="block max-w-75 whitespace-normal">
        {String(raw)}
      </span>
    );
  }

  return String(raw);
}
