import { describe, expect, it } from 'vitest';
import { addToDate, isValidIsoDate, resolveFieldDefaultValue } from '@/src/shared/utils/fieldDefault';

const today = new Date(2026, 0, 31);

describe('field default values', () => {
  it('resolves relative dates from the given day, clamping months to their last day', () => {
    expect(resolveFieldDefaultValue('date', { mode: 'relative', amount: 0, unit: 'day' }, today)).toBe('2026-01-31');
    expect(resolveFieldDefaultValue('date', { mode: 'relative', amount: 1, unit: 'day' }, today)).toBe('2026-02-01');
    expect(resolveFieldDefaultValue('date', { mode: 'relative', amount: 1, unit: 'week' }, today)).toBe('2026-02-07');
    expect(resolveFieldDefaultValue('date', { mode: 'relative', amount: 1, unit: 'month' }, today)).toBe('2026-02-28');
    expect(resolveFieldDefaultValue('date', { mode: 'relative', amount: 11, unit: 'month' }, today)).toBe('2026-12-31');
    expect(resolveFieldDefaultValue('date', { mode: 'absolute', date: '2025-05-04' }, today)).toBe('2025-05-04');
  });

  it('ignores a default whose shape does not match the field type', () => {
    expect(resolveFieldDefaultValue('number', 'x', today)).toBeNull();
    expect(resolveFieldDefaultValue('text', 3, today)).toBeNull();
    expect(resolveFieldDefaultValue('date', '2026-01-01', today)).toBeNull();
    expect(resolveFieldDefaultValue('number', 3, today)).toBe(3);
    expect(resolveFieldDefaultValue('text', null, today)).toBeNull();
  });

  it('adds across years and validates ISO dates', () => {
    expect(addToDate(new Date(2025, 11, 31), 1, 'day').getFullYear()).toBe(2026);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-1-01')).toBe(false);
  });
});
