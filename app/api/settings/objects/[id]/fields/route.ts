import { asc, eq } from 'drizzle-orm';
import { db, isUniqueViolation } from '@/libs/db';
import { objects, objectFields } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, parseRouteId, ApiRouteError } from '@/libs/api';
import { parseObjectFieldDrafts, syncObjectFields } from '@/libs/settings';

/**
 * Substitui a lista completa de partes do objeto (ordem do array = posição),
 * numa transação. Ver `syncObjectFields` em libs/settings.ts.
 */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const objectId = parseRouteId((await params).id);
    if (!objectId) return jsonError(MESSAGES.notFound, 404);

    const body = await request.json().catch(() => null);
    const parsed = parseObjectFieldDrafts(body?.fields);
    if ('error' in parsed) return jsonError(parsed.error, 422);

    const fields = await db.transaction(async (tx) => {
      const [object] = await tx.select({ id: objects.id }).from(objects).where(eq(objects.id, objectId)).limit(1);
      if (!object) throw new ApiRouteError(MESSAGES.notFound, 404);

      const syncError = await syncObjectFields(tx, objectId, parsed.drafts);
      if (syncError) throw new ApiRouteError(syncError);

      return tx.select().from(objectFields).where(eq(objectFields.object_id, objectId)).orderBy(asc(objectFields.position));
    });

    return jsonOk(fields, msg('Partes do objeto salvas com sucesso.', 'Partes del objeto guardadas con éxito.', 'Object parts saved successfully.'));
  } catch (error) {
    if (error instanceof ApiRouteError) return jsonError(error.apiMessage, error.status);
    if (isUniqueViolation(error)) return jsonError(MESSAGES.conflict, 409);

    console.error('[settings/objects/fields:put]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
