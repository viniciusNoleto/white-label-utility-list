import 'server-only';

import { listColumns } from '@/db/schema';
import { applyPositionChanges } from '@/db/positions';
import type { PositionChange } from '@/libs/settings';

export function reorderListColumnsRepository(changes: PositionChange[]): Promise<boolean> {
  return applyPositionChanges(listColumns, changes);
}
