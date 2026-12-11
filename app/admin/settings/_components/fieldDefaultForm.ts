import * as yup from 'yup';
import type { TFunction } from 'i18next';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { EFieldDefaultDateMode } from '@/src/resources/list-field/enums/FieldDefaultDateMode';
import { EFieldDefaultDateUnit } from '@/src/resources/list-field/enums/FieldDefaultDateUnit';
import type { IFieldDefaultValue, IListField } from '@/src/resources/list-field/models/ListField';
import { isMaskedValueValid, isValidMask } from '@/src/shared/utils/mask';
import { MAX_DEFAULT_DATE_AMOUNT } from '@/src/shared/utils/fieldDefault';

export const NO_DEFAULT_DATE = 'none';

export type FieldDefaultDateModeOption = typeof NO_DEFAULT_DATE | `${EFieldDefaultDateMode}`;

export type FieldDefaultFormState = {
  default_text: string;
  default_number: number | null;
  default_date_mode: FieldDefaultDateModeOption;
  default_date: string;
  default_date_amount: number;
  default_date_unit: `${EFieldDefaultDateUnit}`;
};

export function fieldDefaultSchemaShape(t: TFunction) {
  return {
    default_text: yup.string().default('').test('default-mask', t('admin.settings.fields.default.validation.mask'), function defaultMask(value) {
      const { type, mask } = this.parent;
      return !value || type !== EListFieldType.TEXT || !mask || !isValidMask(mask) || isMaskedValueValid(value, mask);
    }),
    default_number: yup.number().default(null).nullable(),
    default_date_mode: yup.string().default(NO_DEFAULT_DATE),
    default_date: yup.string().default('').test('default-date', t('admin.settings.fields.default.validation.date'), function defaultDate(value) {
      return this.parent.type !== EListFieldType.DATE || this.parent.default_date_mode !== EFieldDefaultDateMode.ABSOLUTE || !!value;
    }),
    default_date_amount: yup.number().default(0).test('default-amount', t('admin.settings.fields.default.validation.amount', { max: MAX_DEFAULT_DATE_AMOUNT }), function defaultAmount(value) {
      if (this.parent.type !== EListFieldType.DATE || this.parent.default_date_mode !== EFieldDefaultDateMode.RELATIVE) return true;
      return Number.isInteger(value) && value! >= 0 && value! <= MAX_DEFAULT_DATE_AMOUNT;
    }),
    default_date_unit: yup.string().default(EFieldDefaultDateUnit.DAY),
  };
}

export function emptyFieldDefaultFormState(): FieldDefaultFormState {
  return {
    default_text: '',
    default_number: null,
    default_date_mode: NO_DEFAULT_DATE,
    default_date: '',
    default_date_amount: 0,
    default_date_unit: EFieldDefaultDateUnit.DAY,
  };
}

export function toFieldDefaultFormState({ default_value: value }: Pick<IListField, 'default_value'>): FieldDefaultFormState {
  const state = emptyFieldDefaultFormState();

  if (typeof value === 'string') return { ...state, default_text: value };
  if (typeof value === 'number') return { ...state, default_number: value };
  if (value?.mode === EFieldDefaultDateMode.ABSOLUTE) return { ...state, default_date_mode: value.mode, default_date: value.date };
  if (value?.mode === EFieldDefaultDateMode.RELATIVE) return { ...state, default_date_mode: value.mode, default_date_amount: value.amount, default_date_unit: value.unit };

  return state;
}

export function toFieldDefaultValue(type: `${EListFieldType}`, state: FieldDefaultFormState): IFieldDefaultValue | null {
  switch (type) {
    case EListFieldType.OBJECT:
      return null;
    case EListFieldType.NUMBER:
      return typeof state.default_number === 'number' ? state.default_number : null;
    case EListFieldType.DATE:
      if (state.default_date_mode === EFieldDefaultDateMode.ABSOLUTE) return { mode: EFieldDefaultDateMode.ABSOLUTE, date: state.default_date };
      if (state.default_date_mode === EFieldDefaultDateMode.RELATIVE) {
        return { mode: EFieldDefaultDateMode.RELATIVE, amount: state.default_date_amount, unit: state.default_date_unit };
      }
      return null;
    default:
      return state.default_text?.trim() ? state.default_text : null;
  }
}
