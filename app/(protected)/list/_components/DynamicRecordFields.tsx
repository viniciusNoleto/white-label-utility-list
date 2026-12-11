'use client';

import { useTranslation } from 'react-i18next';
import { FormTextInput } from '@/src/components/form/TextInput';
import { FormTextarea } from '@/src/components/form/Textarea';
import { FormDatePicker } from '@/src/components/form/DatePicker';
import { FormSelect } from '@/src/components/form/Select';
import { FormNumberInput } from '@/src/components/form/Number';
import { FormMaskInput } from '@/src/components/form/MaskInput';
import { UtilsFor } from '@/src/components/utils/For';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import type { IListField } from '@/src/resources/list-field/models/ListField';
import type { InternalList } from '@/src/resources/internal-list/models/InternalList';
import type { ObjectModel } from '@/src/resources/object/models/Object';

type FieldAccessor = (path: string) => { value: any; error?: string; onChange: (value: any) => void; onValidate?: () => void };

function renderFieldWidget({
  type,
  label,
  required,
  fullWidth = false,
  mask,
  path,
  internalListId,
  internalLists,
  field,
}: {
  type: `${EListFieldType}`;
  label: string;
  required: boolean;
  fullWidth?: boolean;
  mask: string | null;
  path: string;
  internalListId: number | null;
  internalLists: InternalList[];
  field: FieldAccessor;
}) {
  const className = fullWidth || type === EListFieldType.LONG_TEXT ? 'form-flex-full' : 'form-flex-half';

  if (type === EListFieldType.SELECT) {
    const options = internalLists.find(l => l.id === internalListId)?.items ?? [];

    return (
      <FormSelect
        label={label}
        placeholder={label}
        data={options}
        valueField="label"
        labelField="label"
        {...field(path)}
        required={required}
        className={className}
      />
    );
  }

  if (type === EListFieldType.DATE) {
    return (
      <FormDatePicker
        label={label}
        {...field(path)}
        required={required}
        className={className}
      />
    );
  }

  if (type === EListFieldType.NUMBER) {
    return (
      <FormNumberInput
        label={label}
        placeholder={label}
        {...field(path)}
        required={required}
        className={className}
      />
    );
  }

  if (type === EListFieldType.LONG_TEXT) {
    return (
      <FormTextarea
        label={label}
        placeholder={label}
        rows={4}
        {...field(path)}
        required={required}
        className={className}
      />
    );
  }

  if (mask) {
    return (
      <FormMaskInput
        label={label}
        mask={mask}
        {...field(path)}
        required={required}
        className={className}
      />
    );
  }

  return (
    <FormTextInput
      label={label}
      placeholder={label}
      {...field(path)}
      required={required}
      className={className}
    />
  );
}

export function DynamicRecordFields({
  fields,
  internalLists,
  objects,
  field,
}: {
  fields: IListField[];
  internalLists: InternalList[];
  objects: ObjectModel[];
  field: FieldAccessor;
}) {
  const { t } = useTranslation();

  return (
    <div className="form-flex">
      <UtilsFor
        each={[...fields].sort((a, b) => a.position - b.position)}
        eachKey={({ item }) => item.id}
      >
        {({ item: listField }) => {
          if (listField.type === EListFieldType.OBJECT) {
            const object = objects.find(o => o.id === listField.object_id);
            const objectFields = object ? [...object.fields].sort((a, b) => a.position - b.position) : [];

            return (
              <div className="form-flex-full flex flex-col gap-3 p-4 rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-neutral-800/40">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 text-[11px] font-medium">
                    {t('list.form.objectBadge')}
                  </span>

                  <span className="text-sm font-medium">
                    {listField.label}
                  </span>
                </div>

                <div className="form-flex">
                  <UtilsFor
                    each={objectFields}
                    eachKey={({ item }) => item.id}
                  >
                    {({ item: objectField }) => renderFieldWidget({
                      type: objectField.type,
                      label: objectField.label,
                      required: listField.required && objectField.required,
                      fullWidth: objectField.full_width,
                      mask: objectField.mask,
                      path: `${listField.key}.${objectField.key}`,
                      internalListId: objectField.internal_list_id,
                      internalLists,
                      field,
                    })}
                  </UtilsFor>
                </div>
              </div>
            );
          }

          return renderFieldWidget({
            type: listField.type,
            label: listField.label,
            required: listField.required,
            mask: listField.mask,
            path: listField.key,
            internalListId: listField.internal_list_id,
            internalLists,
            field,
          });
        }}
      </UtilsFor>
    </div>
  );
}
