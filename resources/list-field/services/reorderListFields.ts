import { appClient } from '@/src/utils/appClient';
import type { PayloadBody } from '@/src/shared/types/api';

export type ReorderListFieldsServicePayload = {
  changes: { id: number; position: number }[];
};

export function reorderListFieldsService({ body }: PayloadBody<ReorderListFieldsServicePayload>) {
  return appClient.patch<null>('/api/settings/fields/reorder', { body });
}
