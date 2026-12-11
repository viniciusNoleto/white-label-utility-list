import type { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export interface IObjectField {
  id: number;
  object_id: number;
  key: string;
  label: string;
  type: `${EListFieldType}`;
  required: boolean;
  full_width: boolean;
  mask: string | null;
  internal_list_id: number | null;
  position: number;
}

export interface IObject {
  id: number;
  key: string;
  name: string;
  fields?: IObjectField[];
}

export class ObjectModel {
  id: number;
  key: string;
  name: string;
  fields: IObjectField[];

  constructor(data: IObject) {
    this.id = data.id;
    this.key = data.key;
    this.name = data.name;
    this.fields = data.fields ?? [];
  }
}
