import 'server-only';

import { db } from '@/db/client';
import { internalListItems, listFields, objectFields } from '@/db/schema';

export async function getListRecordValidationDataRepository() {
  const [fields, subFields, items] = await Promise.all([
    db.select().from(listFields),
    db.select().from(objectFields),
    db.select({ list_id: internalListItems.list_id, label: internalListItems.label }).from(internalListItems),
  ]);

  return { fields, subFields, items };
}
