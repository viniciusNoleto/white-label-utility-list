import { describe, expect, it } from 'vitest';
import { applyMask, isMaskedValueValid, isValidMask, maskPlaceholder } from '@/src/shared/utils/mask';

const CPF = '999.999.999-99';

describe('mask utils', () => {
  it('mirrors the mask as a placeholder', () => {
    expect(maskPlaceholder(CPF)).toBe('___.___.___-__');
    expect(maskPlaceholder('(99) 9999-9999?9')).toBe('(__) ____-_____');
    expect(maskPlaceholder('\\9-999')).toBe('9-___');
  });

  it('validates the mask itself', () => {
    expect(isValidMask(CPF)).toBe(true);
    expect(isValidMask('---')).toBe(false);
    expect(isValidMask('9'.repeat(101))).toBe(false);
  });

  it('validates raw values against the mask', () => {
    expect(isMaskedValueValid('12345678901', CPF)).toBe(true);
    expect(isMaskedValueValid('1234567890', CPF)).toBe(false);
    expect(isMaskedValueValid('123456789012', CPF)).toBe(false);
    expect(isMaskedValueValid('123.456.789-01', CPF)).toBe(false);
    expect(isMaskedValueValid('1199998888', '(99) 9999-9999?9')).toBe(true);
    expect(isMaskedValueValid('11999988887', '(99) 9999-9999?9')).toBe(true);
  });

  it('formats raw values and keeps invalid ones untouched', () => {
    expect(applyMask('12345678901', CPF)).toBe('123.456.789-01');
    expect(applyMask('AB1', 'aa-9')).toBe('AB-1');
    expect(applyMask('legado', CPF)).toBe('legado');
  });
});
