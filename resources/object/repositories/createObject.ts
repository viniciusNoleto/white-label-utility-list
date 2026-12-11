import 'server-only';

import { eq } from 'drizzle-orm';
import { abortReason, db, isUniqueViolation, TransactionAbort } from '@/db/client';
import { objects } from '@/db/schema';
import type { ObjectFieldDraft } from '@/libs/settings';
import { syncObjectFieldsRepository, type SyncObjectFieldsError } from './syncObjectFields';
import type { ObjectFieldRow, ObjectRow } from './getObjects';

export type CreateObjectResult =
  | { ok: true; object: ObjectRow & { fields: ObjectFieldRow[] } }
  | { ok: false; reason: 'key_taken' | SyncObjectFieldsError };

export async function createObjectRepository({ key, name, drafts }: { key: string; name: string; drafts: ObjectFieldDraft[] }): Promise<CreateObjectResult> {
  const [existing] = await db.select({ id: objects.id }).from(objects).where(eq(objects.key, key)).limit(1);

  if (existing) return { ok: false, reason: 'key_taken' };

  try {
    const object = await db.transaction(async (tx) => {
      const [created] = await tx.insert(objects).values({ key, name }).returning();

      const fields = await syncObjectFieldsRepository(created.id, drafts, tx);
      if (typeof fields === 'string') throw new TransactionAbort(fields);

      return { ...created, fields };
    });

    return { ok: true, object };
  } catch (error) {
    const reason = abortReason<SyncObjectFieldsError>(error);

    if (reason) return { ok: false, reason };
    if (isUniqueViolation(error)) return { ok: false, reason: 'key_taken' };

    throw error;
  }
}
