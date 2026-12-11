import { describe, expect, it } from 'vitest';
import { getColumnRefRawValue, getColumnRefs, getColumnTemplateEraseRange, parseColumnTemplate, renderColumnTemplate, splitColumnTemplate } from '@/src/shared/utils/columnTemplate';

describe('column template', () => {
  it('extracts unique field and sub-field references in order', () => {
    expect(parseColumnTemplate('{paciente.cidade}: {paciente.bairro}, { titulo } {paciente.cidade}').map(ref => ref.path))
      .toEqual(['paciente.cidade', 'paciente.bairro', 'titulo']);
    expect(parseColumnTemplate('sem campos {} {Maiuscula}')).toEqual([]);
  });

  it('gives the references of simple and composite columns', () => {
    expect(getColumnRefs({ field_key: 'a', sub_path: 'b', template: null })).toEqual([{ path: 'a.b', field_key: 'a', sub_path: 'b' }]);
    expect(getColumnRefs({ field_key: null, sub_path: null, template: '{x}' })).toEqual([{ path: 'x', field_key: 'x', sub_path: null }]);
  });

  it('renders values in place and returns empty when no part has a value', () => {
    const values = { p: { cidade: 'Recife', bairro: '' } };
    const render = (template: string) => renderColumnTemplate(template, ref => String(getColumnRefRawValue(values, ref) ?? ''));

    expect(render('{p.cidade}: {p.bairro}')).toBe('Recife: ');
    expect(render('{p.bairro} - {p.rua}')).toBe('');
  });

  it('splits the template into text and reference segments', () => {
    expect(splitColumnTemplate('Rua {p.rua}, {n}').map(({ text, ref }) => [text, ref?.path ?? null])).toEqual([
      ['Rua ', null],
      ['{p.rua}', 'p.rua'],
      [', ', null],
      ['{n}', 'n'],
    ]);
    expect(splitColumnTemplate('')).toEqual([]);
  });

  it('erases a whole reference when the caret touches it', () => {
    const template = 'a {p.rua} b';

    expect(getColumnTemplateEraseRange(template, 9, 9, 'backward')).toEqual({ start: 2, end: 9 });
    expect(getColumnTemplateEraseRange(template, 5, 5, 'backward')).toEqual({ start: 2, end: 9 });
    expect(getColumnTemplateEraseRange(template, 2, 2, 'backward')).toBeNull();
    expect(getColumnTemplateEraseRange(template, 2, 2, 'forward')).toEqual({ start: 2, end: 9 });
    expect(getColumnTemplateEraseRange(template, 9, 9, 'forward')).toBeNull();
  });

  it('expands a selection that cuts a reference', () => {
    const template = 'a {p.rua} {n} b';

    expect(getColumnTemplateEraseRange(template, 0, 4, 'backward')).toEqual({ start: 0, end: 9 });
    expect(getColumnTemplateEraseRange(template, 5, 12, 'forward')).toEqual({ start: 2, end: 13 });
    expect(getColumnTemplateEraseRange(template, 0, 9, 'backward')).toBeNull();
  });
});
