import type { EListFieldType } from '../enums/ListFieldType';
import type { EFieldDefaultDateMode } from '../enums/FieldDefaultDateMode';
import type { EFieldDefaultDateUnit } from '../enums/FieldDefaultDateUnit';

export type IFieldDefaultDate =
  | { mode: `${EFieldDefaultDateMode.ABSOLUTE}`; date: string }
  | { mode: `${EFieldDefaultDateMode.RELATIVE}`; amount: number; unit: `${EFieldDefaultDateUnit}` };

export type IFieldDefaultValue = string | number | IFieldDefaultDate;

export interface IListField {
  id: number;
  key: string;
  label: string;
  type: `${EListFieldType}`;
  required: boolean;
  mask: string | null;
  default_value: IFieldDefaultValue | null;
  internal_list_id: number | null;
  object_id: number | null;
  position: number;
}
