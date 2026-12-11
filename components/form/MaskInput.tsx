import { useState } from 'react';
import { MaskInput, type MaskInputProps } from '@mantine/core';
import { FormInputPropsOnChange, FormInputPropsOnValidate } from './types';
import { useNotFirstEffect } from '@/src/utils/hooks';
import { applyMask, maskPlaceholder } from '@/src/shared/utils/mask';

export type FormMaskInputProps = FormInputPropsOnChange<Omit<MaskInputProps, 'mask'>, string> & FormInputPropsOnValidate & {
  mask: string
};

export function FormMaskInput({ value, onChange, onValidate, mask, ...props }: FormMaskInputProps) {
  const currentValue = value ?? '';
  const [emittedValue, setEmittedValue] = useState(currentValue);
  const [inputVersion, setInputVersion] = useState(0);

  // O MaskInput só controla o próprio DOM: valor vindo de fora (reset, edição) exige remontar o input.
  if (currentValue !== emittedValue) {
    setEmittedValue(currentValue);
    setInputVersion(version => version + 1);
  }

  useNotFirstEffect(() => {
    onValidate?.();
  }, [value]);

  function handleChangeRaw(raw: string) {
    setEmittedValue(raw);
    onChange?.(raw);
  }

  return (
    <MaskInput
      key={`${mask}-${inputVersion}`}
      placeholder={maskPlaceholder(mask)}
      {...props}
      mask={mask}
      defaultValue={applyMask(currentValue, mask)}
      onChangeRaw={handleChangeRaw}
      onBlur={onValidate}
    />
  );
}
