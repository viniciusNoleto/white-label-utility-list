import 'server-only';

import { and, eq } from 'drizzle-orm';
import { db, type DbExecutor } from '@/db/client';
import { internalListItems } from '@/db/schema';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { internalListExistsRepository } from '@/src/resources/internal-list/repositories/internalListExists';
import { objectExistsRepository } from '@/src/resources/object/repositories/objectExists';
import type { IFieldDefaultValue } from '@/src/resources/list-field/models/ListField';

export type FieldReferenceError = 'list_required' | 'list_not_found' | 'object_required' | 'object_not_found' | 'default_not_in_list';

export async function checkFieldReferencesRepository(
  { type, internalListId, objectId, defaultValue = null }: { type: string; internalListId: number | null; objectId: number | null; defaultValue?: IFieldDefaultValue | null },
  executor: DbExecutor = db,
): Promise<FieldReferenceError | null> {
  if (type === EListFieldType.SELECT) {
    if (!internalListId) return 'list_required';
    if (!await internalListExistsRepository(internalListId, executor)) return 'list_not_found';

    // Comparação exata: o registro guarda o rótulo e a validação dele também é sensível a maiúsculas.
    if (typeof defaultValue === 'string') {
      const [item] = await executor
        .select({ id: internalListItems.id })
        .from(internalListItems)
        .where(and(eq(internalListItems.list_id, internalListId), eq(internalListItems.label, defaultValue)))
        .limit(1);

      if (!item) return 'default_not_in_list';
    }
  }

  if (type === EListFieldType.OBJECT) {
    if (!objectId) return 'object_required';
    if (!await objectExistsRepository(objectId, executor)) return 'object_not_found';
  }

  return null;
}
