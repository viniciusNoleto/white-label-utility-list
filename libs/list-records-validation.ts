import 'server-only';

import { db } from '@/libs/db';
import { listFields, objectFields, internalListItems } from '@/db/schema';
import { msg } from '@/libs/api';
import type { ApiMessage } from '@/shared/types/api';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';

/** Teto do JSON de um registro — impede que um usuário aprovado grave megabytes num `jsonb`. */
export const MAX_RECORD_VALUES_BYTES = 64 * 1024;

const MAX_LENGTH_BY_TYPE: Partial<Record<`${EListFieldType}`, number>> = {
  [EListFieldType.TEXT]: 1000,
  [EListFieldType.LONG_TEXT]: 10000,
};

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

type FieldDefinition = {
  key: string;
  label: string;
  type: `${EListFieldType}`;
  required: boolean;
  internal_list_id: number | null;
};

export type ValidationResult =
  | { ok: true; values: Record<string, unknown> }
  | { ok: false; message: ApiMessage };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilled(value: unknown) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

function requiredError(label: string, parentLabel?: string): ApiMessage {
  return parentLabel
    ? msg(`O campo "${label}" é obrigatório em "${parentLabel}".`, `El campo "${label}" es obligatorio en "${parentLabel}".`, `Field "${label}" is required in "${parentLabel}".`)
    : msg(`O campo "${label}" é obrigatório.`, `El campo "${label}" es obligatorio.`, `Field "${label}" is required.`);
}

function invalidError(label: string): ApiMessage {
  return msg(`O valor do campo "${label}" é inválido.`, `El valor del campo "${label}" no es válido.`, `The value of field "${label}" is invalid.`);
}

function isValidDate(value: string) {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Valida e normaliza um valor escalar. Devolve `{ value }` (valor normalizado) ou
 * `{ error }`. `previous` é o valor já salvo no registro: um select cujo item foi
 * removido da lista continua aceito se não mudou — senão editar qualquer outro
 * campo do registro passaria a falhar.
 */
function normalizeScalar(field: FieldDefinition, raw: unknown, itemsByList: Map<number, Set<string>>, previous: unknown): { value: unknown } | { error: ApiMessage } {
  // Vazio segue a mesma representação que o formulário do front usa (dynamicSchema.ts):
  // número vazio é `null` (yup.number().nullable()); os demais são `''` (yup.string()).
  // Gravar `null` numa data quebrava a edição: o yup.string() do front reprova `null`.
  if (!isFilled(raw)) {
    return field.type === EListFieldType.NUMBER ? { value: null } : { value: '' };
  }

  switch (field.type) {
    case EListFieldType.NUMBER: {
      const number = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw.trim()) : NaN;
      return Number.isFinite(number) ? { value: number } : { error: invalidError(field.label) };
    }
    case EListFieldType.DATE:
      return typeof raw === 'string' && isValidDate(raw) ? { value: raw } : { error: invalidError(field.label) };
    case EListFieldType.SELECT: {
      if (typeof raw !== 'string') return { error: invalidError(field.label) };

      const allowed = field.internal_list_id !== null ? itemsByList.get(field.internal_list_id) : undefined;
      return allowed?.has(raw) || raw === previous ? { value: raw } : { error: invalidError(field.label) };
    }
    default: {
      if (typeof raw !== 'string' && typeof raw !== 'number') return { error: invalidError(field.label) };

      const text = String(raw);
      const maxLength = MAX_LENGTH_BY_TYPE[field.type];

      return maxLength && text.length > maxLength ? { error: invalidError(field.label) } : { value: text };
    }
  }
}

/**
 * Valida os valores de um registro contra os campos configurados e devolve os
 * valores normalizados que devem ser gravados.
 *
 * Antes só checava obrigatoriedade: qualquer usuário aprovado conseguia gravar
 * texto em campo numérico, datas inválidas, opções inexistentes, arrays ou
 * chaves arbitrárias no `jsonb`. Agora:
 * - só chaves de campos configurados são aceitas (o resto é descartado);
 * - cada valor é checado pelo tipo do campo (número, data `YYYY-MM-DD`, opção
 *   existente na lista, tamanho de texto);
 * - subcampos obrigatórios de um objeto só são exigidos quando o objeto é
 *   obrigatório ou foi parcialmente preenchido (espelha `buildListRecordSchema` do front);
 * - em uma edição, chaves de campos que já foram excluídos são preservadas a
 *   partir do registro existente (a exclusão de um campo promete não apagar dados).
 */
export async function validateListRecordValues(input: unknown, existing: Record<string, unknown> | null = null): Promise<ValidationResult> {
  if (!isPlainObject(input)) return { ok: false, message: msg('Dados inválidos.', 'Datos inválidos.', 'Invalid data.') };

  if (JSON.stringify(input).length > MAX_RECORD_VALUES_BYTES) {
    return { ok: false, message: msg('O registro é grande demais.', 'El registro es demasiado grande.', 'The record is too large.') };
  }

  const [fields, objectFieldRows, itemRows] = await Promise.all([
    db.select().from(listFields),
    db.select().from(objectFields),
    db.select({ list_id: internalListItems.list_id, label: internalListItems.label }).from(internalListItems),
  ]);

  const itemsByList = new Map<number, Set<string>>();
  for (const item of itemRows) {
    if (!itemsByList.has(item.list_id)) itemsByList.set(item.list_id, new Set());
    itemsByList.get(item.list_id)!.add(item.label);
  }

  const knownKeys = new Set(fields.map(field => field.key));
  const values: Record<string, unknown> = {};

  // Preserva dados de campos excluídos (só existem no registro antigo).
  if (existing) {
    for (const [key, value] of Object.entries(existing)) {
      if (!knownKeys.has(key)) values[key] = value;
    }
  }

  for (const field of fields) {
    const raw = input[field.key];
    const previous = existing?.[field.key];

    if (field.type === EListFieldType.OBJECT) {
      const subFields = objectFieldRows.filter(sub => sub.object_id === field.object_id);
      const rawObject = isPlainObject(raw) ? raw : {};

      if (raw !== undefined && raw !== null && !isPlainObject(raw)) return { ok: false, message: invalidError(field.label) };

      const isPartiallyFilled = subFields.some(sub => isFilled(rawObject[sub.key]));

      if (!field.required && !isPartiallyFilled) {
        values[field.key] = null;
        continue;
      }

      const objectValue: Record<string, unknown> = {};
      const previousObject = isPlainObject(previous) ? previous : {};

      for (const sub of subFields) {
        if (sub.required && !isFilled(rawObject[sub.key])) return { ok: false, message: requiredError(sub.label, field.label) };

        const normalized = normalizeScalar(sub, rawObject[sub.key], itemsByList, previousObject[sub.key]);
        if ('error' in normalized) return { ok: false, message: normalized.error };

        objectValue[sub.key] = normalized.value;
      }

      values[field.key] = objectValue;
      continue;
    }

    if (field.required && !isFilled(raw)) return { ok: false, message: requiredError(field.label) };

    const normalized = normalizeScalar(field, raw, itemsByList, previous);
    if ('error' in normalized) return { ok: false, message: normalized.error };

    values[field.key] = normalized.value;
  }

  return { ok: true, values };
}
