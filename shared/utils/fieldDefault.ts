import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import { EFieldDefaultDateMode } from '@/src/resources/list-field/enums/FieldDefaultDateMode';
import { EFieldDefaultDateUnit } from '@/src/resources/list-field/enums/FieldDefaultDateUnit';
import type { IFieldDefaultValue } from '@/src/resources/list-field/models/ListField';

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const MAX_DEFAULT_DATE_AMOUNT = 999;

export function isValidIsoDate(value: string) {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;

  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function toIsoDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

// Somar meses fixa no último dia do mês de destino (31/01 + 1 mês = 28/02), como as agendas fazem.
export function addToDate(from: Date, amount: number, unit: `${EFieldDefaultDateUnit}`) {
  if (unit !== EFieldDefaultDateUnit.MONTH) {
    return new Date(from.getFullYear(), from.getMonth(), from.getDate() + amount * (unit === EFieldDefaultDateUnit.WEEK ? 7 : 1));
  }

  const lastDayOfTargetMonth = new Date(from.getFullYear(), from.getMonth() + amount + 1, 0).getDate();

  return new Date(from.getFullYear(), from.getMonth() + amount, Math.min(from.getDate(), lastDayOfTargetMonth));
}

// Valor inicial do campo no formulário de um registro novo; datas relativas partem do dia em que o formulário abre.
export function resolveFieldDefaultValue(type: `${EListFieldType}`, defaultValue: IFieldDefaultValue | null, today: Date): string | number | null {
  if (defaultValue === null) return null;

  if (type === EListFieldType.DATE) {
    if (typeof defaultValue !== 'object') return null;
    if (defaultValue.mode === EFieldDefaultDateMode.ABSOLUTE) return defaultValue.date;

    return toIsoDate(addToDate(today, defaultValue.amount, defaultValue.unit));
  }

  if (type === EListFieldType.NUMBER) return typeof defaultValue === 'number' ? defaultValue : null;

  return typeof defaultValue === 'string' ? defaultValue : null;
}
