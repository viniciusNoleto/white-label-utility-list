import 'server-only';

import { max } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns } from '@/db/schema';
import { getColumnRefs } from '@/src/shared/utils/columnTemplate';
import { getColumnRefResolverRepository } from './getColumnRefResolver';
import type { ListColumnRow } from './getListColumns';

export type CreateListColumnResult = { ok: true; column: ListColumnRow } | { ok: false; reason: 'invalid_target' };

export type CreateListColumnValues =
  | { field_key: string; sub_path: string | null; template: null; label: string }
  | { field_key: null; sub_path: null; template: string; label: string };

export async function createListColumnRepository(values: CreateListColumnValues): Promise<CreateListColumnResult> {
  const refs = getColumnRefs(values);
  const resolveRef = await getColumnRefResolverRepository();

  if (refs.length === 0 || refs.some(ref => !resolveRef(ref))) return { ok: false, reason: 'invalid_target' };

  const [{ value: maxPosition }] = await db.select({ value: max(listColumns.position) }).from(listColumns);

  const [column] = await db.insert(listColumns).values({
    ...values,
    position: (maxPosition ?? -1) + 1,
  }).returning();

  return { ok: true, column };
}
