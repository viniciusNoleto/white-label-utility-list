import 'server-only';

import { and, eq, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { db } from './client';

import type { PositionChange } from '@/libs/settings';

export async function applyPositionChanges(
  table: PgTable & { id: PgColumn; position: PgColumn },
  changes: PositionChange[],
  scope?: SQL,
): Promise<boolean> {
  try {
    await db.transaction(async (tx) => {
      for (const change of changes) {
        const updated = await tx
          .update(table)
          .set({ position: change.position } as never)
          .where(scope ? and(eq(table.id, change.id), scope) : eq(table.id, change.id))
          .returning({ id: table.id });

        if (updated.length === 0) throw new RowsNotFound();
      }
    });

    return true;
  } catch (error) {
    if (error instanceof RowsNotFound) return false;
    throw error;
  }
}

class RowsNotFound extends Error {}
