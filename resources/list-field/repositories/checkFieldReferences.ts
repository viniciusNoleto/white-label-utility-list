import 'server-only';

import { db, type DbExecutor } from '@/db/client';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { internalListExistsRepository } from '@/src/resources/internal-list/repositories/internalListExists';
import { objectExistsRepository } from '@/src/resources/object/repositories/objectExists';

export type FieldReferenceError = 'list_required' | 'list_not_found' | 'object_required' | 'object_not_found';

export async function checkFieldReferencesRepository(
  { type, internalListId, objectId }: { type: string; internalListId: number | null; objectId: number | null },
  executor: DbExecutor = db,
): Promise<FieldReferenceError | null> {
  if (type === EListFieldType.SELECT) {
    if (!internalListId) return 'list_required';
    if (!await internalListExistsRepository(internalListId, executor)) return 'list_not_found';
  }

  if (type === EListFieldType.OBJECT) {
    if (!objectId) return 'object_required';
    if (!await objectExistsRepository(objectId, executor)) return 'object_not_found';
  }

  return null;
}
