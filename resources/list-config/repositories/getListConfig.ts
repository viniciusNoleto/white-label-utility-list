import 'server-only';

import { getListFieldsRepository } from '@/src/resources/list-field/repositories/getListFields';
import { getListColumnsRepository } from '@/src/resources/list-column/repositories/getListColumns';
import { getInternalListsRepository } from '@/src/resources/internal-list/repositories/getInternalLists';
import { getObjectsRepository } from '@/src/resources/object/repositories/getObjects';

export async function getListConfigRepository() {
  const [fields, columns, internalLists, objects] = await Promise.all([
    getListFieldsRepository(),
    getListColumnsRepository(),
    getInternalListsRepository(),
    getObjectsRepository(),
  ]);

  return { fields, columns, internal_lists: internalLists, objects };
}
