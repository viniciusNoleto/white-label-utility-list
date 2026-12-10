import { appClient } from '@/src/utils/appClient';
import type { IObject } from '../models/Object';
import type { PayloadBody } from '@/src/shared/types/api';
import type { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export type CreateObjectServicePayload = {
  key: string;
  name: string;
  /** Partes criadas junto com o objeto, na mesma transação (ordem = posição). */
  fields?: {
    key: string;
    label: string;
    type: `${EListFieldType}`;
    required: boolean;
    internal_list_id: number | null;
  }[];
};

export function createObjectService({ body }: PayloadBody<CreateObjectServicePayload>) {
  return appClient.post<IObject>('/api/settings/objects', { body });
}
