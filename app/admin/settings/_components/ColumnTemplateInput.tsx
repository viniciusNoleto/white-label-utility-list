'use client';

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FormSelect } from '@/src/components/form/Select';
import { FormTextarea } from '@/src/components/form/Textarea';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import { EListFieldType } from '@/src/resources/list-field/enums/ListFieldType';
import type { IListField } from '@/src/resources/list-field/models/ListField';
import type { ObjectModel } from '@/src/resources/object/models/Object';
import { getColumnTemplateEraseRange, splitColumnTemplate } from '@/src/shared/utils/columnTemplate';

const MIRRORED_STYLES = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
] as const;

export function ColumnTemplateInput({
  value,
  onChange,
  onValidate,
  error,
  fields,
  objects,
}: {
  value: string;
  onChange: (value: string) => void;
  onValidate?: () => void;
  error?: string;
  fields: IListField[];
  objects: ObjectModel[];
}) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<number | null>(null);
  const [mirrorStyle, setMirrorStyle] = useState<CSSProperties>({});

  const refOptions = useMemo(() => [...fields]
    .sort((a, b) => a.position - b.position)
    .flatMap((field) => {
      if (field.type !== EListFieldType.OBJECT) return [{ value: field.key, label: field.label }];

      const object = objects.find(o => o.id === field.object_id);

      return [...(object?.fields ?? [])]
        .sort((a, b) => a.position - b.position)
        .map(subField => ({ value: `${field.key}.${subField.key}`, label: `${field.label} › ${subField.label}` }));
    }), [fields, objects]);

  const knownPaths = useMemo(() => new Set(refOptions.map(option => option.value)), [refOptions]);
  const segments = useMemo(() => splitColumnTemplate(value ?? ''), [value]);

  useLayoutEffect(() => {
    if (!textareaRef.current) return;

    const computed = getComputedStyle(textareaRef.current);
    setMirrorStyle(Object.fromEntries(MIRRORED_STYLES.map(property => [property, computed[property]])));
  }, []);

  function insertRef(path: string | null) {
    if (!path) return;

    const current = value ?? '';
    const position = caretRef.current ?? current.length;
    const ref = `{${path}}`;

    onChange(current.slice(0, position) + ref + current.slice(position));
    caretRef.current = position + ref.length;

    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(caretRef.current!, caretRef.current!);
    });
  }

  // A seleção é ampliada e o apagar fica com o navegador, para o Ctrl+Z continuar funcionando.
  function expandErasureToWholeRef(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Backspace' && event.key !== 'Delete') return;

    const textarea = event.currentTarget;
    const range = getColumnTemplateEraseRange(
      textarea.value,
      textarea.selectionStart,
      textarea.selectionEnd,
      event.key === 'Backspace' ? 'backward' : 'forward',
    );

    if (range) textarea.setSelectionRange(range.start, range.end);
  }

  return (
    <>
      <FormSelect
        label={t('admin.settings.columns.template.insert.label')}
        placeholder={t('admin.settings.columns.template.insert.placeholder')}
        data={refOptions}
        value={null}
        onChange={insertRef}
        searchable
        className="col-span-12"
      />

      <FormTextarea
        ref={textareaRef}
        label={t('admin.settings.columns.template.label')}
        placeholder={t('admin.settings.columns.template.placeholder')}
        description={t('admin.settings.columns.template.description')}
        value={value}
        onChange={onChange}
        onValidate={onValidate}
        onKeyDown={expandErasureToWholeRef}
        onSelect={(event) => { caretRef.current = event.currentTarget.selectionStart; }}
        error={error}
        autosize
        minRows={3}
        required
        className="col-span-12"
        styles={{
          input: {
            fontFamily: 'var(--mantine-font-family-monospace)',
            color: 'transparent',
            caretColor: 'var(--mantine-color-text)',
          },
        }}
        inputContainer={children => (
          <div className="relative">
            {children}

            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap wrap-break-word border-solid border-transparent"
              style={{ ...mirrorStyle, color: 'var(--mantine-color-text)' }}
            >
              <UtilsFor
                each={segments}
                eachKey={({ item }) => item.start}
              >
                {({ item }) => (
                  <UtilsIf
                    cases={[
                      {
                        condition: !item.ref,
                        content: () => item.text,
                      },
                      {
                        content: () => (
                          <span
                            className={knownPaths.has(item.ref!.path)
                              ? 'rounded-sm bg-blue-500/15 text-blue-700 shadow-[0_0_0_1px] shadow-blue-500/30 dark:text-blue-300'
                              : 'rounded-sm bg-red-500/15 text-red-700 shadow-[0_0_0_1px] shadow-red-500/30 dark:text-red-300'}
                          >
                            {item.text}
                          </span>
                        ),
                      },
                    ]}
                  />
                )}
              </UtilsFor>

              {' '}
            </div>
          </div>
        )}
      />
    </>
  );
}
