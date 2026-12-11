import 'server-only';

import { asc } from 'drizzle-orm';
import { db } from '@/db/client';
import { listFields } from '@/db/schema';

export type ListFieldRow = typeof listFields.$inferSelect;

export function getListFieldsRepository(): Promise<ListFieldRow[]> {
  return db.select().from(listFields).orderBy(asc(listFields.position));
}
