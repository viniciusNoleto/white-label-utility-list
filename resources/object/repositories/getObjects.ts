import 'server-only';

import { asc } from 'drizzle-orm';
import { db } from '@/db/client';
import { objectFields, objects } from '@/db/schema';

export type ObjectRow = typeof objects.$inferSelect;
export type ObjectFieldRow = typeof objectFields.$inferSelect;

export async function getObjectsRepository(): Promise<(ObjectRow & { fields: ObjectFieldRow[] })[]> {
  const [rows, fields] = await Promise.all([
    db.select().from(objects).orderBy(asc(objects.name)),
    db.select().from(objectFields).orderBy(asc(objectFields.position)),
  ]);

  return rows.map(object => ({
    ...object,
    fields: fields.filter(field => field.object_id === object.id),
  }));
}
