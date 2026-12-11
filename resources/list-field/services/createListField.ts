import { appClient } from '@/src/utils/appClient';
import type { IFieldDefaultValue, IListField } from '../models/ListField';
import type { PayloadBody } from '@/src/shared/types/api';
import type { EListFieldType } from '../enums/ListFieldType';

export type CreateListFieldServicePayload = {
  key: string;
  label: string;
  type: `${EListFieldType}`;
  required: boolean;
  mask?: string | null;
  default_value?: IFieldDefaultValue | null;
  internal_list_id?: number | null;
  object_id?: number | null;
};

export function createListFieldService({ body }: PayloadBody<CreateListFieldServicePayload>) {
  return appClient.post<IListField>('/api/settings/fields', { body });
}
