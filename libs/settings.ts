import 'server-only';

import { msg } from '@/libs/api';
import type { ApiMessage } from '@/shared/types/api';
import type { FieldReferenceError } from '@/src/resources/list-field/repositories/checkFieldReferences';
import { EListFieldType, OBJECT_FIELD_TYPES } from '@/src/resources/list-field/enums/ListFieldType';
import { isMaskedValueValid, isValidMask } from '@/shared/utils/mask';
import { isValidIsoDate, MAX_DEFAULT_DATE_AMOUNT } from '@/shared/utils/fieldDefault';
import { MAX_LENGTH_BY_TYPE } from '@/libs/list-records-validation';
import { EFieldDefaultDateMode } from '@/src/resources/list-field/enums/FieldDefaultDateMode';
import { EFieldDefaultDateUnit } from '@/src/resources/list-field/enums/FieldDefaultDateUnit';
import type { IFieldDefaultValue } from '@/src/resources/list-field/models/ListField';
import { MAX_COLUMN_TEMPLATE_LENGTH, parseColumnTemplate } from '@/shared/utils/columnTemplate';

export const LIST_FIELD_TYPES: readonly string[] = Object.values(EListFieldType);
export const OBJECT_SUB_FIELD_TYPES: readonly string[] = OBJECT_FIELD_TYPES;

export const KEY_PATTERN = /^[a-z0-9_]{1,100}$/;

export const NOTHING_TO_UPDATE = msg('Nenhum campo para atualizar.', 'Ningún campo para actualizar.', 'Nothing to update.');

export const FIELD_REFERENCE_MESSAGES: Record<FieldReferenceError, ApiMessage> = {
  list_required: msg('Campos do tipo seleção precisam de uma lista interna.', 'Los campos de tipo selección necesitan una lista interna.', 'Select fields need an internal list.'),
  list_not_found: msg('A lista interna informada não existe.', 'La lista interna indicada no existe.', 'The given internal list does not exist.'),
  object_required: msg('Campos do tipo objeto precisam de um objeto.', 'Los campos de tipo objeto necesitan un objeto.', 'Object fields need an object.'),
  object_not_found: msg('O objeto informado não existe.', 'El objeto indicado no existe.', 'The given object does not exist.'),
  default_not_in_list: msg('O valor padrão não é um item da lista interna.', 'El valor predeterminado no es un elemento de la lista interna.', 'The default value is not an item of the internal list.'),
};

export const DUPLICATED_ITEM_LABEL = msg('Já existe um item com esse rótulo nesta lista.', 'Ya existe un elemento con esa etiqueta en esta lista.', 'An item with this label already exists in this list.');

// `undefined` = não enviado, `null` = limpar, `false` = inválido.
export function parseOptionalId(value: unknown): number | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : false;
}

// `undefined` = não enviado, `null` = sem máscara, `false` = inválida.
export function parseOptionalMask(value: unknown): string | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string') return false;

  const mask = value.trim();
  if (!mask) return null;

  return isValidMask(mask) ? mask : false;
}

const DEFAULT_DATE_UNITS: readonly string[] = Object.values(EFieldDefaultDateUnit);

// `undefined` = não enviado, `null` = sem padrão, `false` = inválido para o tipo. Itens de select são conferidos no repository.
export function parseFieldDefaultValue(value: unknown, type: string, mask: string | null): IFieldDefaultValue | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null || value === '' || type === EListFieldType.OBJECT) return null;

  if (type === EListFieldType.NUMBER) return typeof value === 'number' && Number.isFinite(value) ? value : false;

  if (type === EListFieldType.DATE) {
    const raw = value as Record<string, unknown>;

    if (raw?.mode === EFieldDefaultDateMode.ABSOLUTE) {
      return typeof raw.date === 'string' && isValidIsoDate(raw.date) ? { mode: EFieldDefaultDateMode.ABSOLUTE, date: raw.date } : false;
    }

    if (raw?.mode === EFieldDefaultDateMode.RELATIVE) {
      const amount = raw.amount;
      const valid = Number.isInteger(amount) && (amount as number) >= 0 && (amount as number) <= MAX_DEFAULT_DATE_AMOUNT && DEFAULT_DATE_UNITS.includes(raw.unit as string);

      return valid ? { mode: EFieldDefaultDateMode.RELATIVE, amount: amount as number, unit: raw.unit as `${EFieldDefaultDateUnit}` } : false;
    }

    return false;
  }

  if (typeof value !== 'string') return false;

  const text = type === EListFieldType.SELECT ? value.trim() : value;
  if (!text.trim()) return null;

  const maxLength = MAX_LENGTH_BY_TYPE[type as `${EListFieldType}`] ?? 255;
  if (text.length > maxLength) return false;
  if (type === EListFieldType.TEXT && mask && !isMaskedValueValid(text, mask)) return false;

  return text;
}

export const INVALID_COLUMN_TARGET = msg(
  'A coluna aponta para um campo (ou subcampo) que não existe.',
  'La columna apunta a un campo (o subcampo) que no existe.',
  'The column points to a field (or sub-field) that does not exist.',
);

// `false` = inválido; a existência dos campos citados é conferida no repository.
export function parseColumnTemplateInput(value: unknown): string | false {
  if (typeof value !== 'string') return false;

  const template = value.trim();
  if (!template || template.length > MAX_COLUMN_TEMPLATE_LENGTH || parseColumnTemplate(template).length === 0) return false;

  return template;
}

export type PositionChange = { id: number; position: number };

export function parsePositionChanges(body: unknown): PositionChange[] | null {
  const changes = (body as { changes?: unknown })?.changes;
  if (!Array.isArray(changes) || changes.length === 0 || changes.length > 500) return null;

  const parsed = changes.map(change => ({ id: Number(change?.id), position: Number(change?.position) }));
  const valid = parsed.every(change => Number.isInteger(change.id) && change.id > 0 && Number.isInteger(change.position) && change.position >= 0);

  if (!valid || new Set(parsed.map(change => change.id)).size !== parsed.length) return null;

  return parsed;
}

export type ObjectFieldDraft = {
  id: number | null;
  key: string;
  label: string;
  type: string;
  required: boolean;
  full_width: boolean;
  mask: string | null;
  internal_list_id: number | null;
};

export const INVALID_PARTS = msg('As partes do objeto são inválidas.', 'Las partes del objeto no son válidas.', 'The object parts are invalid.');
const DUPLICATED_PART_KEY = msg('Há partes com a mesma chave neste objeto.', 'Hay partes con la misma clave en este objeto.', 'There are parts with the same key in this object.');

export function parseObjectFieldDrafts(value: unknown): { drafts: ObjectFieldDraft[] } | { error: ApiMessage } {
  if (!Array.isArray(value) || value.length > 200) return { error: INVALID_PARTS };

  const drafts: ObjectFieldDraft[] = [];

  for (const raw of value) {
    const id = parseOptionalId(raw?.id);
    const internalListId = parseOptionalId(raw?.internal_list_id);
    const mask = parseOptionalMask(raw?.mask);
    const key = typeof raw?.key === 'string' ? raw.key.trim() : '';
    const label = typeof raw?.label === 'string' ? raw.label.trim() : '';
    const type = raw?.type;

    if (id === false || internalListId === false || mask === false || !KEY_PATTERN.test(key) || !label || label.length > 150 || !OBJECT_SUB_FIELD_TYPES.includes(type)) {
      return { error: INVALID_PARTS };
    }

    drafts.push({
      id: id ?? null,
      key,
      label,
      type,
      required: !!raw?.required,
      full_width: type !== EListFieldType.LONG_TEXT && !!raw?.full_width,
      mask: type === EListFieldType.TEXT ? (mask ?? null) : null,
      internal_list_id: type === EListFieldType.SELECT ? (internalListId ?? null) : null,
    });
  }

  if (new Set(drafts.map(draft => draft.key)).size !== drafts.length) return { error: DUPLICATED_PART_KEY };

  return { drafts };
}
