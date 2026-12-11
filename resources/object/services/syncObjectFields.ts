import { appClient } from '@/src/utils/appClient';
import type { IObjectField } from '../models/Object';
import type { PayloadBody } from '@/src/shared/types/api';
import type { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

export type SyncObjectFieldsServicePayload = {
  fields: {
    id: number | null;
    key: string;
    label: string;
    type: `${EListFieldType}`;
    required: boolean;
    full_width: boolean;
    mask: string | null;
    internal_list_id: number | null;
  }[];
};

export function syncObjectFieldsService({ objectId, body }: { objectId: number } & PayloadBody<SyncObjectFieldsServicePayload>) {
  return appClient.put<IObjectField[]>(`/api/settings/objects/${objectId}/fields`, { body });
}
