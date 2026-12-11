import 'server-only';

import { asc } from 'drizzle-orm';
import { db } from '@/db/client';
import { listColumns } from '@/db/schema';

export type ListColumnRow = typeof listColumns.$inferSelect;

export function getListColumnsRepository(): Promise<ListColumnRow[]> {
  return db.select().from(listColumns).orderBy(asc(listColumns.position));
}
