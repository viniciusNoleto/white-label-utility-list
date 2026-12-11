'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FormButton } from '@/src/components/form/Button';
import { UtilsIf } from '@/src/components/utils/If';
import { StatusShell, StatusShellLink } from '@/src/components/layout/StatusShell';

export default function RouteError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error('[route-error]', error.digest ?? '', error);
  }, [error]);

  return (
    <StatusShell
      code="500"
      eyebrow={t('errorBoundary.eyebrow')}
      title={t('errorBoundary.title')}
      subtitle={t('errorBoundary.description')}
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <FormButton
          color="primary"
          size="md"
          leftIcon="lucide:rotate-cw"
          className="sm:flex-1"
          onClick={() => unstable_retry()}
        >
          {t('errorBoundary.retry')}
        </FormButton>

        <StatusShellLink href="/">
          {t('errorBoundary.home')}
        </StatusShellLink>
      </div>

      <UtilsIf condition={error.digest}>
        {() => (
          <p className="flex items-center justify-between gap-4 pt-6 font-mono text-[11px] text-gray-400 border-t border-dashed border-gray-200 dark:text-gray-500 dark:border-neutral-800">
            <span className="uppercase tracking-[0.16em]">
              {t('errorBoundary.reference')}
            </span>

            <span className="truncate select-all text-gray-600 dark:text-gray-300">
              {error.digest}
            </span>
          </p>
        )}
      </UtilsIf>
    </StatusShell>
  );
}
