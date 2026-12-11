import 'server-only';

import { and, eq, isNotNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns } from '@/db/schema';
import { parseColumnTemplate } from '@/src/shared/utils/columnTemplate';
import { getColumnRefResolverRepository } from './getColumnRefResolver';
import type { ListColumnRow } from './getListColumns';

export type UpdateListColumnResult = { ok: true; column: ListColumnRow } | { ok: false; reason: 'not_found' | 'invalid_target' };

export async function updateListColumnRepository(columnId: number, patch: Partial<Pick<ListColumnRow, 'label' | 'position' | 'template'>>): Promise<UpdateListColumnResult> {
  if (patch.template !== undefined) {
    const refs = parseColumnTemplate(patch.template ?? '');
    const resolveRef = await getColumnRefResolverRepository();

    if (refs.length === 0 || refs.some(ref => !resolveRef(ref))) return { ok: false, reason: 'invalid_target' };
  }

  // Template só vale para coluna composta: numa coluna simples ele mudaria o tipo dela.
  const condition = patch.template !== undefined
    ? and(eq(listColumns.id, columnId), isNotNull(listColumns.template))
    : eq(listColumns.id, columnId);

  const [updated] = await db.update(listColumns).set(patch).where(condition).returning();

  return updated ? { ok: true, column: updated } : { ok: false, reason: 'not_found' };
}
