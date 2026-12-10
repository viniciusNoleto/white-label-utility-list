import { appClient } from '@/src/utils/appClient';
import type { PayloadBody } from '@/src/shared/types/api';

export type ReorderInternalListItemsServicePayload = {
  changes: { id: number; position: number }[];
};

/** Reorder em lote — o servidor aplica todas as posições numa transação (tudo ou nada). */
export function reorderInternalListItemsService({ listId, body }: { listId: number } & PayloadBody<ReorderInternalListItemsServicePayload>) {
  return appClient.patch<null>(`/api/settings/lists/${listId}/items/reorder`, { body });
}
