import { appClient } from '@/src/utils/appClient';
import type { IObjectField } from '../models/Object';
import type { PayloadBody } from '@/src/shared/types/api';
import type { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export type SyncObjectFieldsServicePayload = {
  /** Lista completa de partes; `id: null` cria, ids ausentes são removidos, a ordem define a posição. */
  fields: {
    id: number | null;
    key: string;
    label: string;
    type: `${EListFieldType}`;
    required: boolean;
    internal_list_id: number | null;
  }[];
};

export function syncObjectFieldsService({ objectId, body }: { objectId: number } & PayloadBody<SyncObjectFieldsServicePayload>) {
  return appClient.put<IObjectField[]>(`/api/settings/objects/${objectId}/fields`, { body });
}
