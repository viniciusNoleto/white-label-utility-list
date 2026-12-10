import 'server-only';

import { and, eq, inArray, isNotNull, notInArray, sql, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { db, type DbExecutor } from '@/libs/db';
import { internalListItems, internalLists, listColumns, listFields, listRecords, objectFields, objects } from '@/db/schema';
import { msg } from '@/libs/api';
import type { ApiMessage } from '@/shared/types/api';
import { EListFieldType, OBJECT_FIELD_TYPES } from '@/src/resources/list-field/enums/ListFieldType';

/**
 * Fonte única dos tipos aceitos. Antes cada route handler tinha sua própria
 * cópia de `VALID_TYPES` (4 cópias) — um tipo novo exigiria lembrar de todas.
 */
export const LIST_FIELD_TYPES: readonly string[] = Object.values(EListFieldType);
export const OBJECT_SUB_FIELD_TYPES: readonly string[] = OBJECT_FIELD_TYPES;

/** Formato de chave aceito pelo front (`/^[a-z0-9_]+$/`) — o servidor passa a exigir o mesmo. */
export const KEY_PATTERN = /^[a-z0-9_]{1,100}$/;

export const NOTHING_TO_UPDATE = msg('Nenhum campo para atualizar.', 'Ningún campo para actualizar.', 'Nothing to update.');

const LIST_NOT_FOUND = msg('A lista interna informada não existe.', 'La lista interna indicada no existe.', 'The given internal list does not exist.');
const OBJECT_NOT_FOUND = msg('O objeto informado não existe.', 'El objeto indicado no existe.', 'The given object does not exist.');
const LIST_REQUIRED = msg('Campos do tipo seleção precisam de uma lista interna.', 'Los campos de tipo selección necesitan una lista interna.', 'Select fields need an internal list.');
const OBJECT_REQUIRED = msg('Campos do tipo objeto precisam de um objeto.', 'Los campos de tipo objeto necesitan un objeto.', 'Object fields need an object.');

/**
 * Interpreta um id opcional vindo do body: `undefined` = não enviado,
 * `null` = limpar, número = id. Qualquer outra coisa é inválida (`false`).
 */
export function parseOptionalId(value: unknown): number | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : false;
}

/**
 * Confere as referências de um campo: select precisa de uma lista que exista,
 * object precisa de um objeto que exista. Antes o id era gravado sem checagem —
 * um id inexistente estourava a FK (500 genérico) ou, se nulo, criava um campo
 * de seleção sem opções.
 */
export async function validateFieldReferences(
  executor: DbExecutor,
  { type, internalListId, objectId }: { type: string; internalListId: number | null; objectId?: number | null },
): Promise<ApiMessage | null> {
  if (type === EListFieldType.SELECT) {
    if (!internalListId) return LIST_REQUIRED;

    const [list] = await executor.select({ id: internalLists.id }).from(internalLists).where(eq(internalLists.id, internalListId)).limit(1);
    if (!list) return LIST_NOT_FOUND;
  }

  if (type === EListFieldType.OBJECT) {
    if (!objectId) return OBJECT_REQUIRED;

    const [object] = await executor.select({ id: objects.id }).from(objects).where(eq(objects.id, objectId)).limit(1);
    if (!object) return OBJECT_NOT_FOUND;
  }

  return null;
}

export type PositionChange = { id: number; position: number };

/** Valida o corpo de um reorder em lote: `{ changes: [{ id, position }] }`, ids únicos, no máximo 500. */
export function parsePositionChanges(body: unknown): PositionChange[] | null {
  const changes = (body as { changes?: unknown })?.changes;
  if (!Array.isArray(changes) || changes.length === 0 || changes.length > 500) return null;

  const parsed = changes.map(change => ({ id: Number(change?.id), position: Number(change?.position) }));
  const valid = parsed.every(change => Number.isInteger(change.id) && change.id > 0 && Number.isInteger(change.position) && change.position >= 0);

  if (!valid || new Set(parsed.map(change => change.id)).size !== parsed.length) return null;

  return parsed;
}

export class RowsNotFoundError extends Error {}

/**
 * Aplica um reorder inteiro numa transação.
 *
 * Antes o client disparava N PUTs em paralelo (`Promise.all`); se um falhasse,
 * o rollback acontecia só no cache do client e o banco ficava com posições
 * parciais/duplicadas. Agora é tudo ou nada: se algum id não existir (ou não
 * pertencer ao escopo, ex.: item de outra lista), nada é gravado.
 */
export async function applyPositionChanges(
  table: PgTable & { id: PgColumn; position: PgColumn },
  changes: PositionChange[],
  scope?: SQL,
) {
  await db.transaction(async (tx) => {
    for (const change of changes) {
      const updated = await tx
        .update(table)
        .set({ position: change.position } as never)
        .where(scope ? and(eq(table.id, change.id), scope) : eq(table.id, change.id))
        .returning({ id: table.id });

      if (updated.length === 0) throw new RowsNotFoundError();
    }
  });
}

/**
 * Remove colunas que apontam para algo que deixou de existir.
 *
 * `list_columns.field_key`/`sub_path` são strings (não há FK possível para um
 * caminho dentro de um jsonb). Antes, excluir um campo, um subcampo de objeto
 * ou mudar o tipo de um campo deixava colunas órfãs — vazias na tabela e no
 * export. Chamado na mesma transação da mudança que as tornou órfãs.
 */
export async function removeOrphanColumns(executor: DbExecutor) {
  const [fields, subFields] = await Promise.all([
    executor.select({ key: listFields.key, type: listFields.type, object_id: listFields.object_id }).from(listFields),
    executor.select({ object_id: objectFields.object_id, key: objectFields.key }).from(objectFields),
  ]);

  const fieldKeys = fields.map(field => field.key);

  // Colunas cujo campo não existe mais.
  await executor
    .delete(listColumns)
    .where(fieldKeys.length > 0 ? notInArray(listColumns.field_key, fieldKeys) : undefined);

  // Colunas de subcampo cujo campo não é mais objeto, ou cujo subcampo não existe no objeto atual.
  const subPathColumns = await executor
    .select({ id: listColumns.id, field_key: listColumns.field_key, sub_path: listColumns.sub_path })
    .from(listColumns)
    .where(isNotNull(listColumns.sub_path));

  const orphanIds = subPathColumns
    .filter((column) => {
      const field = fields.find(f => f.key === column.field_key);
      if (!field || field.type !== EListFieldType.OBJECT) return true;
      return !subFields.some(sub => sub.object_id === field.object_id && sub.key === column.sub_path);
    })
    .map(column => column.id);

  if (orphanIds.length > 0) await executor.delete(listColumns).where(inArray(listColumns.id, orphanIds));
}

export type ObjectFieldDraft = {
  id: number | null;
  key: string;
  label: string;
  type: string;
  required: boolean;
  internal_list_id: number | null;
};

const INVALID_PARTS = msg('As partes do objeto são inválidas.', 'Las partes del objeto no son válidas.', 'The object parts are invalid.');
const DUPLICATED_PART_KEY = msg('Há partes com a mesma chave neste objeto.', 'Hay partes con la misma clave en este objeto.', 'There are parts with the same key in this object.');

/** Valida a lista completa de partes de um objeto (ordem do array = posição). */
export function parseObjectFieldDrafts(value: unknown): { drafts: ObjectFieldDraft[] } | { error: ApiMessage } {
  if (!Array.isArray(value) || value.length > 200) return { error: INVALID_PARTS };

  const drafts: ObjectFieldDraft[] = [];

  for (const raw of value) {
    const id = parseOptionalId(raw?.id);
    const internalListId = parseOptionalId(raw?.internal_list_id);
    const key = typeof raw?.key === 'string' ? raw.key.trim() : '';
    const label = typeof raw?.label === 'string' ? raw.label.trim() : '';
    const type = raw?.type;

    if (id === false || internalListId === false || !KEY_PATTERN.test(key) || !label || label.length > 150 || !OBJECT_SUB_FIELD_TYPES.includes(type)) {
      return { error: INVALID_PARTS };
    }

    drafts.push({
      id: id ?? null,
      key,
      label,
      type,
      required: !!raw?.required,
      internal_list_id: type === EListFieldType.SELECT ? (internalListId ?? null) : null,
    });
  }

  if (new Set(drafts.map(draft => draft.key)).size !== drafts.length) return { error: DUPLICATED_PART_KEY };

  return { drafts };
}

/**
 * Sincroniza as partes de um objeto com a lista enviada, numa transação:
 * remove as que sumiram, atualiza as existentes, cria as novas e grava as
 * posições. A ordem (remover antes de criar) importa: com `UNIQUE(object_id, key)`,
 * trocar uma parte "nome" por outra "nome" falharia se a criação viesse antes.
 *
 * Substitui os N POST/PUT/DELETE paralelos que o client disparava — se um
 * falhasse no meio, o objeto ficava pela metade.
 */
export async function syncObjectFields(tx: DbExecutor, objectId: number, drafts: ObjectFieldDraft[]): Promise<ApiMessage | null> {
  for (const draft of drafts) {
    const referenceError = await validateFieldReferences(tx, { type: draft.type, internalListId: draft.internal_list_id });
    if (referenceError) return referenceError;
  }

  const current = await tx.select({ id: objectFields.id }).from(objectFields).where(eq(objectFields.object_id, objectId));
  const currentIds = new Set(current.map(field => field.id));

  if (drafts.some(draft => draft.id !== null && !currentIds.has(draft.id))) return INVALID_PARTS;

  const keptIds = drafts.flatMap(draft => draft.id !== null ? [draft.id] : []);
  const removedIds = [...currentIds].filter(id => !keptIds.includes(id));

  if (removedIds.length > 0) await tx.delete(objectFields).where(inArray(objectFields.id, removedIds));

  for (const [position, draft] of drafts.entries()) {
    const values = { label: draft.label, type: draft.type as never, required: draft.required, internal_list_id: draft.internal_list_id, position };

    if (draft.id !== null) {
      // A chave de uma parte existente é imutável: os registros já gravados usam essa chave no jsonb.
      await tx.update(objectFields).set(values).where(eq(objectFields.id, draft.id));
    } else {
      await tx.insert(objectFields).values({ ...values, object_id: objectId, key: draft.key });
    }
  }

  await removeOrphanColumns(tx);

  return null;
}


const DUPLICATED_ITEM_LABEL = msg('Já existe um item com esse rótulo nesta lista.', 'Ya existe un elemento con esa etiqueta en esta lista.', 'An item with this label already exists in this list.');

/**
 * Registros guardam o RÓTULO do item escolhido num select (não o id). Dois itens
 * com o mesmo rótulo na mesma lista seriam indistinguíveis nos dados — então o
 * rótulo precisa ser único dentro da lista.
 */
export async function ensureItemLabelAvailable(executor: DbExecutor, listId: number, label: string, ignoreItemId?: number): Promise<ApiMessage | null> {
  const rows = await executor
    .select({ id: internalListItems.id })
    .from(internalListItems)
    .where(and(eq(internalListItems.list_id, listId), sql`lower(${internalListItems.label}) = lower(${label})`));

  return rows.some(row => row.id !== ignoreItemId) ? DUPLICATED_ITEM_LABEL : null;
}

/**
 * Propaga a troca de rótulo de um item para os registros que o usam.
 *
 * Como o select grava o rótulo, renomear um item deixava os registros antigos
 * com um valor que não existe mais na lista (sumiam do filtro, perdiam a cor do
 * badge). Atualiza tanto campos de topo (`values->campo`) quanto subcampos de
 * objeto (`values->campo->subcampo`) ligados à lista.
 */
export async function renameItemInRecords(executor: DbExecutor, listId: number, oldLabel: string, newLabel: string) {
  if (oldLabel === newLabel) return;

  const [fields, subFields] = await Promise.all([
    executor.select({ key: listFields.key, type: listFields.type, internal_list_id: listFields.internal_list_id, object_id: listFields.object_id }).from(listFields),
    executor.select({ object_id: objectFields.object_id, key: objectFields.key }).from(objectFields).where(eq(objectFields.internal_list_id, listId)),
  ]);

  const paths: string[][] = [
    ...fields.filter(field => field.type === EListFieldType.SELECT && field.internal_list_id === listId).map(field => [field.key]),
    ...fields
      .filter(field => field.type === EListFieldType.OBJECT)
      .flatMap(field => subFields.filter(sub => sub.object_id === field.object_id).map(sub => [field.key, sub.key])),
  ];

  for (const path of paths) {
    const pgPath = `{${path.join(',')}}`;

    await executor
      .update(listRecords)
      .set({ values: sql`jsonb_set(${listRecords.values}, ${pgPath}::text[], to_jsonb(${newLabel}::text))`, updated_at: new Date() })
      .where(sql`${listRecords.values} #>> ${pgPath}::text[] = ${oldLabel}`);
  }
}
