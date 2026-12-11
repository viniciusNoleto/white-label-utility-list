import 'server-only';

import { abortReason, db, isUniqueViolation, TransactionAbort } from '@/db/client';
import type { ObjectFieldDraft } from '@/libs/settings';
import { objectExistsRepository } from './objectExists';
import { syncObjectFieldsRepository, type SyncObjectFieldsError } from './syncObjectFields';
import type { ObjectFieldRow } from './getObjects';

export type UpdateObjectFieldsResult =
  | { ok: true; fields: ObjectFieldRow[] }
  | { ok: false; reason: 'not_found' | 'conflict' | SyncObjectFieldsError };

export async function updateObjectFieldsRepository(objectId: number, drafts: ObjectFieldDraft[]): Promise<UpdateObjectFieldsResult> {
  try {
    const fields = await db.transaction(async (tx) => {
      if (!await objectExistsRepository(objectId, tx)) throw new TransactionAbort('not_found');

      const synced = await syncObjectFieldsRepository(objectId, drafts, tx);
      if (typeof synced === 'string') throw new TransactionAbort(synced);

      return synced;
    });

    return { ok: true, fields };
  } catch (error) {
    const reason = abortReason<'not_found' | SyncObjectFieldsError>(error);

    if (reason) return { ok: false, reason };
    if (isUniqueViolation(error)) return { ok: false, reason: 'conflict' };

    throw error;
  }
}
