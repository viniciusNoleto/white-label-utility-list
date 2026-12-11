'use client';

import { CopyButton, HoverCard } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { FormButton } from '@/src/components/form/Button';
import { UtilsFor } from '@/src/components/utils/For';

export function MaskedValueCell({ raw, masked }: { raw: string; masked: string }) {
  const { t } = useTranslation();

  const copyOptions = [
    { key: 'masked', value: masked, label: t('list.table.copy.masked') },
    { key: 'raw', value: raw, label: t('list.table.copy.raw') },
  ];

  return (
    <HoverCard
      position="top"
      shadow="md"
      openDelay={150}
      withArrow
    >
      <HoverCard.Target>
        <span className="cursor-default">
          {masked}
        </span>
      </HoverCard.Target>

      <HoverCard.Dropdown className="flex gap-1 p-1">
        <UtilsFor
          each={copyOptions}
          eachKey={({ item }) => item.key}
        >
          {({ item: option }) => (
            <CopyButton value={option.value}>
              {({ copied, copy }) => (
                <FormButton
                  size="compact-xs"
                  variant={copied ? 'light' : 'subtle'}
                  color={copied ? 'green' : 'gray'}
                  leftIcon={copied ? 'lucide:check' : 'lucide:copy'}
                  onClick={copy}
                >
                  {copied ? t('list.table.copy.copied') : option.label}
                </FormButton>
              )}
            </CopyButton>
          )}
        </UtilsFor>
      </HoverCard.Dropdown>
    </HoverCard>
  );
}
