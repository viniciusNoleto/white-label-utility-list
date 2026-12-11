import _get from 'lodash-es/get';
import { Badge } from '@mantine/core';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { EInternalListDisplayStyle } from '@/src/resources/internal-list/enums/InternalListDisplayStyle';
import type { IListColumn } from '@/src/resources/list-column/models/ListColumn';
import type { IListField } from '@/src/resources/list-field/models/ListField';
import type { InternalList } from '@/src/resources/internal-list/models/InternalList';
import type { ObjectModel } from '@/src/resources/object/models/Object';
import { applyMask } from '@/src/shared/utils/mask';
import { MaskedValueCell } from './MaskedValueCell';

export function formatColumnValue(
  values: Record<string, any>,
  column: IListColumn,
  fieldsByKey: Record<string, IListField>,
  internalListsById: Record<number, InternalList>,
  objectsById: Record<number, ObjectModel>,
) {
  const field = fieldsByKey[column.field_key];
  const valueField = column.sub_path
    ? objectsById[field?.object_id ?? 0]?.fields.find(objectField => objectField.key === column.sub_path)
    : field;
  const raw = column.sub_path
    ? _get(values, `${column.field_key}.${column.sub_path}`)
    : values[column.field_key];

  if (raw === null || raw === undefined || raw === '') return '—';

  if (field?.type === EListFieldType.DATE && typeof raw === 'string') {
    const [year, month, day] = raw.split('-');
    if (year && month && day) return `${day}/${month}/${year}`;
  }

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

  if (field?.type === EListFieldType.SELECT && field.internal_list_id) {
    const list = internalListsById[field.internal_list_id];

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

  if (field?.type === EListFieldType.LONG_TEXT) {
    return (
      <span className="block max-w-75 whitespace-normal">
        {String(raw)}
      </span>
    );
  }

  return String(raw);
}
