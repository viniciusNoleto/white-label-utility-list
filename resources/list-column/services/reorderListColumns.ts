import { appClient } from '@/src/utils/appClient';
import type { PayloadBody } from '@/src/shared/types/api';

export type ReorderListColumnsServicePayload = {
  changes: { id: number; position: number }[];
};

/** Reorder em lote — o servidor aplica todas as posições numa transação (tudo ou nada). */
export function reorderListColumnsService({ body }: PayloadBody<ReorderListColumnsServicePayload>) {
  return appClient.patch<null>('/api/settings/columns/reorder', { body });
}
