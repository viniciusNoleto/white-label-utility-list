import { eq, max } from 'drizzle-orm';
import { db, isUniqueViolation } from '@/libs/db';
import { listFields } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { KEY_PATTERN, LIST_FIELD_TYPES, parseOptionalId, validateFieldReferences } from '@/libs/settings';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

const FIELD_KEY_TAKEN = msg('Já existe um campo com essa chave.', 'Ya existe un campo con esa clave.', 'A field with this key already exists.');

export async function GET(request: Request) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const rows = await db.select().from(listFields).orderBy(listFields.position);
    return jsonOk(rows, MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/fields:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const type = body?.type;
    const internalListId = parseOptionalId(body?.internal_list_id);
    const objectId = parseOptionalId(body?.object_id);

    if (!KEY_PATTERN.test(key) || !label || label.length > 150 || !LIST_FIELD_TYPES.includes(type) || internalListId === false || objectId === false) {
      return jsonError(MESSAGES.invalidPayload, 422);
    }

    const references = {
      internal_list_id: type === EListFieldType.SELECT ? (internalListId ?? null) : null,
      object_id: type === EListFieldType.OBJECT ? (objectId ?? null) : null,
    };

    const referenceError = await validateFieldReferences(db, { type, internalListId: references.internal_list_id, objectId: references.object_id });
    if (referenceError) return jsonError(referenceError, 422);

    const [existing] = await db.select({ id: listFields.id }).from(listFields).where(eq(listFields.key, key)).limit(1);
    if (existing) return jsonError(FIELD_KEY_TAKEN, 409);

    const [{ value: maxPosition }] = await db.select({ value: max(listFields.position) }).from(listFields);

    const [created] = await db.insert(listFields).values({
      key,
      label,
      type,
      required: !!body.required,
      ...references,
      position: (maxPosition ?? -1) + 1,
    }).returning();

    return jsonOk(created, msg('Campo criado com sucesso.', 'Campo creado con éxito.', 'Field created successfully.'), 201);
  } catch (error) {
    if (isUniqueViolation(error)) return jsonError(FIELD_KEY_TAKEN, 409);

    console.error('[settings/fields:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
