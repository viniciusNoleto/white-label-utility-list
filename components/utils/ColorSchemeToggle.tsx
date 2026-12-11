'use client';

import { useComputedColorScheme, useMantineColorScheme } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { FormButton } from '@/src/components/form/Button';

export function ColorSchemeToggle() {
  const { t } = useTranslation();
  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme('light', { getInitialValueInEffect: true });

  return (
    <FormButton
      variant="default"
      color="gray"
      icon={computedColorScheme === 'dark' ? 'lucide:sun' : 'lucide:moon'}
      tooltip={t('header.colorScheme.label')}
      onClick={() => setColorScheme(computedColorScheme === 'dark' ? 'light' : 'dark')}
      className="px-2.5!"
    />
  );
}
