import 'server-only';

import { listFields } from '@/db/schema';
import { applyPositionChanges } from '@/db/positions';
import type { PositionChange } from '@/libs/settings';

export function reorderListFieldsRepository(changes: PositionChange[]): Promise<boolean> {
  return applyPositionChanges(listFields, changes);
}
