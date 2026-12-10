import { eq, asc } from 'drizzle-orm';
import { db, isUniqueViolation } from '@/libs/db';
import { objects, objectFields } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES, ApiRouteError } from '@/libs/api';
import { KEY_PATTERN, parseObjectFieldDrafts, syncObjectFields } from '@/libs/settings';

const OBJECT_KEY_TAKEN = msg('Já existe um objeto com essa chave.', 'Ya existe un objeto con esa clave.', 'An object with this key already exists.');

export async function GET(request: Request) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const rows = await db.select().from(objects).orderBy(objects.name);
    const fields = await db.select().from(objectFields).orderBy(asc(objectFields.position));

    const data = rows.map(object => ({
      ...object,
      fields: fields.filter(field => field.object_id === object.id),
    }));

    return jsonOk(data, MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/objects:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

/** Cria o objeto e suas partes (`fields`, opcional) numa única transação. */
export async function POST(request: Request) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';

    if (!KEY_PATTERN.test(key) || !name || name.length > 150) return jsonError(MESSAGES.invalidPayload, 422);

    const parsedFields = parseObjectFieldDrafts(body?.fields ?? []);
    if ('error' in parsedFields) return jsonError(parsedFields.error, 422);
    if (parsedFields.drafts.some(draft => draft.id !== null)) return jsonError(MESSAGES.invalidPayload, 422);

    const [existing] = await db.select({ id: objects.id }).from(objects).where(eq(objects.key, key)).limit(1);
    if (existing) return jsonError(OBJECT_KEY_TAKEN, 409);

    const created = await db.transaction(async (tx) => {
      const [object] = await tx.insert(objects).values({ key, name }).returning();

      const syncError = await syncObjectFields(tx, object.id, parsedFields.drafts);
      if (syncError) throw new ApiRouteError(syncError);

      const fields = await tx.select().from(objectFields).where(eq(objectFields.object_id, object.id)).orderBy(asc(objectFields.position));

      return { ...object, fields };
    });

    return jsonOk(created, msg('Objeto criado com sucesso.', 'Objeto creado con éxito.', 'Object created successfully.'), 201);
  } catch (error) {
    if (error instanceof ApiRouteError) return jsonError(error.apiMessage, error.status);
    if (isUniqueViolation(error)) return jsonError(OBJECT_KEY_TAKEN, 409);

    console.error('[settings/objects:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
