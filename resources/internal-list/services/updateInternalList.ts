import { appClient } from '@/src/utils/appClient';
import { instantiate } from '@/src/utils/instantiate';
import { InternalList, type IInternalList } from '../models/InternalList';
import type { EInternalListDisplayStyle } from '../enums/InternalListDisplayStyle';
import type { PayloadBody } from '@/src/shared/types/api';

export type UpdateInternalListServicePayload = {
  name?: string;
  display_style?: `${EInternalListDisplayStyle}`;
};

export function updateInternalListService({ listId, body }: { listId: number } & PayloadBody<UpdateInternalListServicePayload>) {
  return appClient.put<IInternalList>(`/api/settings/lists/${listId}`, { body }).then(instantiate(InternalList));
}
