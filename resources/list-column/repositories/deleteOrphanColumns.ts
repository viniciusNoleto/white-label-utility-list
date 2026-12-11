import 'server-only';

import { inArray } from 'drizzle-orm';
import { db, type DbExecutor } from '@/db/client';
import { listColumns } from '@/db/schema';
import { getColumnRefs } from '@/src/shared/utils/columnTemplate';
import { getColumnRefResolverRepository } from './getColumnRefResolver';

// Colunas não têm FK para campos: excluir campo/subcampo ou mudar o tipo deixaria colunas órfãs.
export async function deleteOrphanColumnsRepository(executor: DbExecutor = db) {
  const [resolveRef, columns] = await Promise.all([
    getColumnRefResolverRepository(executor),
    executor.select({ id: listColumns.id, field_key: listColumns.field_key, sub_path: listColumns.sub_path, template: listColumns.template }).from(listColumns),
  ]);

  const orphanIds = columns
    .filter((column) => {
      const refs = getColumnRefs(column);
      return refs.length === 0 || refs.some(ref => !resolveRef(ref));
    })
    .map(column => column.id);

  if (orphanIds.length > 0) await executor.delete(listColumns).where(inArray(listColumns.id, orphanIds));
}
