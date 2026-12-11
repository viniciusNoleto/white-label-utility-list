'use client';

import { useTranslation } from 'react-i18next';
import { FormTextInput } from '@/src/components/form/TextInput';
import { FormTextarea } from '@/src/components/form/Textarea';
import { FormNumberInput } from '@/src/components/form/Number';
import { FormSelect } from '@/src/components/form/Select';
import { FormMaskInput } from '@/src/components/form/MaskInput';
import { FormDatePicker } from '@/src/components/form/DatePicker';
import { UtilsIf } from '@/src/components/utils/If';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { EFieldDefaultDateMode } from '@/src/resources/list-field/enums/FieldDefaultDateMode';
import { EFieldDefaultDateUnit } from '@/src/resources/list-field/enums/FieldDefaultDateUnit';
import type { InternalList } from '@/src/resources/internal-list/models/InternalList';
import { isValidMask } from '@/src/shared/utils/mask';
import { MAX_DEFAULT_DATE_AMOUNT } from '@/src/shared/utils/fieldDefault';
import { NO_DEFAULT_DATE } from './fieldDefaultForm';

type FieldAccessor = (path: string) => { value: any; error?: string; onChange: (value: any) => void; onValidate?: () => void };

const DATE_MODES = [NO_DEFAULT_DATE, ...Object.values(EFieldDefaultDateMode)];
const DATE_UNITS = Object.values(EFieldDefaultDateUnit);

export function FieldDefaultValueInputs({
  type,
  mask,
  internalListId,
  dateMode,
  internalLists,
  field,
}: {
  type: `${EListFieldType}`;
  mask: string;
  internalListId: number | null;
  dateMode: string;
  internalLists: InternalList[];
  field: FieldAccessor;
}) {
  const { t } = useTranslation();

  const label = t('admin.settings.fields.default.label');
  const description = t('admin.settings.fields.default.description');
  const trimmedMask = mask.trim();

  return (
    <UtilsIf
      cases={[
        {
          condition: type === EListFieldType.OBJECT,
          content: () => null,
        },
        {
          condition: type === EListFieldType.SELECT,
          content: () => (
            <FormSelect
              label={label}
              description={description}
              placeholder={t('admin.settings.fields.default.selectPlaceholder')}
              data={[...(internalLists.find(list => list.id === internalListId)?.items ?? [])].sort((a, b) => a.position - b.position)}
              valueField="label"
              labelField="label"
              {...field('default_text')}
              disabled={!internalListId}
              className="col-span-12"
            />
          ),
        },
        {
          condition: type === EListFieldType.NUMBER,
          content: () => (
            <FormNumberInput
              label={label}
              description={description}
              placeholder={t('admin.settings.fields.default.placeholder')}
              {...field('default_number')}
              className="col-span-12"
            />
          ),
        },
        {
          condition: type === EListFieldType.LONG_TEXT,
          content: () => (
            <FormTextarea
              label={label}
              description={description}
              placeholder={t('admin.settings.fields.default.placeholder')}
              rows={3}
              {...field('default_text')}
              className="col-span-12"
            />
          ),
        },
        {
          condition: type === EListFieldType.TEXT && !!trimmedMask && isValidMask(trimmedMask),
          content: () => (
            <FormMaskInput
              label={label}
              description={description}
              mask={trimmedMask}
              {...field('default_text')}
              className="col-span-12"
            />
          ),
        },
        {
          condition: type === EListFieldType.DATE,
          content: () => (
            <>
              <FormSelect
                label={label}
                description={t('admin.settings.fields.default.date.description')}
                data={DATE_MODES.map(value => ({ value, label: t(`admin.settings.fields.default.date.modes.${value}`) }))}
                {...field('default_date_mode')}
                clearable={false}
                className="col-span-12"
              />

              <UtilsIf condition={dateMode === EFieldDefaultDateMode.ABSOLUTE}>
                {() => (
                  <FormDatePicker
                    label={t('admin.settings.fields.default.date.date')}
                    {...field('default_date')}
                    required
                    className="col-span-12"
                  />
                )}
              </UtilsIf>

              <UtilsIf condition={dateMode === EFieldDefaultDateMode.RELATIVE}>
                {() => (
                  <>
                    <FormNumberInput
                      label={t('admin.settings.fields.default.date.amount')}
                      description={t('admin.settings.fields.default.date.amountDescription')}
                      min={0}
                      max={MAX_DEFAULT_DATE_AMOUNT}
                      allowDecimal={false}
                      allowNegative={false}
                      {...field('default_date_amount')}
                      required
                      className="col-span-12"
                    />

                    <FormSelect
                      label={t('admin.settings.fields.default.date.unit')}
                      data={DATE_UNITS.map(value => ({ value, label: t(`admin.settings.fields.default.date.units.${value}`) }))}
                      {...field('default_date_unit')}
                      clearable={false}
                      required
                      className="col-span-12"
                    />
                  </>
                )}
              </UtilsIf>
            </>
          ),
        },
        {
          content: () => (
            <FormTextInput
              label={label}
              description={description}
              placeholder={t('admin.settings.fields.default.placeholder')}
              {...field('default_text')}
              className="col-span-12"
            />
          ),
        },
      ]}
    />
  );
}
