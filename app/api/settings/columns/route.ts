import { and, eq, max } from 'drizzle-orm';
import { db } from '@/libs/db';
import { listColumns, listFields, objectFields } from '@/db/schema';
import { requireApiAdmin } from '@/libs/auth/dal';
import { jsonOk, jsonError, msg, MESSAGES } from '@/libs/api';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

const INVALID_TARGET = msg(
  'A coluna aponta para um campo (ou subcampo) que não existe.',
  'La columna apunta a un campo (o subcampo) que no existe.',
  'The column points to a field (or sub-field) that does not exist.',
);

export async function GET(request: Request) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const rows = await db.select().from(listColumns).orderBy(listColumns.position);
    return jsonOk(rows, MESSAGES.operationOk);
  } catch (error) {
    console.error('[settings/columns:get]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}

export async function POST(request: Request) {
  const { response } = await requireApiAdmin(request);
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const field_key = typeof body?.field_key === 'string' ? body.field_key.trim() : '';
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const sub_path = typeof body?.sub_path === 'string' && body.sub_path.trim() ? body.sub_path.trim() : null;

    if (!field_key || !label || label.length > 150) return jsonError(MESSAGES.invalidPayload, 422);

    // `field_key`/`sub_path` não têm FK (são caminhos dentro do jsonb); a existência é conferida aqui.
    const [field] = await db.select().from(listFields).where(eq(listFields.key, field_key)).limit(1);
    if (!field) return jsonError(INVALID_TARGET, 422);

    if (sub_path) {
      if (field.type !== EListFieldType.OBJECT || !field.object_id) return jsonError(INVALID_TARGET, 422);

      const [subField] = await db
        .select({ id: objectFields.id })
        .from(objectFields)
        .where(and(eq(objectFields.object_id, field.object_id), eq(objectFields.key, sub_path)))
        .limit(1);

      if (!subField) return jsonError(INVALID_TARGET, 422);
    }

    const [{ value: maxPosition }] = await db.select({ value: max(listColumns.position) }).from(listColumns);

    const [created] = await db.insert(listColumns).values({
      field_key,
      sub_path,
      label,
      position: (maxPosition ?? -1) + 1,
    }).returning();

    return jsonOk(created, msg('Coluna criada com sucesso.', 'Columna creada con éxito.', 'Column created successfully.'), 201);
  } catch (error) {
    console.error('[settings/columns:post]', error);
    return jsonError(MESSAGES.serverError, 500);
  }
}
