// Mesmos tokens padrão do MaskInput do Mantine: a máscara salva no campo é repassada a ele sem tradução.
const MASK_TOKENS: Record<string, RegExp> = {
  '9': /[0-9]/,
  a: /[A-Za-z]/,
  A: /[A-Z]/,
  '*': /[A-Za-z0-9]/,
  '#': /[-+0-9]/,
};

export const MAX_MASK_LENGTH = 100;

type MaskSlot = { char: string; pattern: RegExp | null; optional: boolean };

function parseMask(mask: string): MaskSlot[] {
  const slots: MaskSlot[] = [];
  let optional = false;

  for (let index = 0; index < mask.length; index++) {
    const char = mask[index];

    if (char === '\\' && index + 1 < mask.length) {
      index++;
      slots.push({ char: mask[index], pattern: null, optional });
      continue;
    }

    if (char === '?') {
      optional = true;
      continue;
    }

    slots.push({ char, pattern: MASK_TOKENS[char] ?? null, optional });
  }

  return slots;
}

export function isValidMask(mask: string) {
  return mask.length <= MAX_MASK_LENGTH && parseMask(mask).some(slot => slot.pattern);
}

export function maskPlaceholder(mask: string) {
  return parseMask(mask).map(slot => slot.pattern ? '_' : slot.char).join('');
}

export function isMaskedValueValid(raw: string, mask: string) {
  const tokens = parseMask(mask).filter(slot => slot.pattern);
  const requiredCount = tokens.filter(slot => !slot.optional).length;

  if (raw.length < requiredCount || raw.length > tokens.length) return false;

  return [...raw].every((char, index) => tokens[index].pattern!.test(char));
}

export function applyMask(raw: string, mask: string) {
  if (!isMaskedValueValid(raw, mask)) return raw;

  let result = '';
  let rawIndex = 0;

  for (const slot of parseMask(mask)) {
    if (!slot.pattern) {
      result += slot.char;
      continue;
    }

    if (rawIndex >= raw.length) break;

    result += raw[rawIndex];
    rawIndex++;
  }

  return result;
}
