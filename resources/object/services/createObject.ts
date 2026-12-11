import { appClient } from '@/src/utils/appClient';
import { instantiate } from '@/src/utils/instantiate';
import { ObjectModel, type IObject } from '../models/Object';
import type { PayloadBody } from '@/src/shared/types/api';
import type { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export type CreateObjectServicePayload = {
  key: string;
  name: string;
  fields?: {
    key: string;
    label: string;
    type: `${EListFieldType}`;
    required: boolean;
    full_width: boolean;
    mask: string | null;
    internal_list_id: number | null;
  }[];
};

export function createObjectService({ body }: PayloadBody<CreateObjectServicePayload>) {
  return appClient.post<IObject>('/api/settings/objects', { body }).then(instantiate(ObjectModel));
}
