'use client';

import { useTranslation } from 'react-i18next';
import { StatusShell, StatusShellLink } from '@/src/components/layout/StatusShell';

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <StatusShell
      code="404"
      eyebrow={t('notFound.eyebrow')}
      title={t('notFound.title')}
      subtitle={t('notFound.description')}
    >
      <StatusShellLink href="/">
        {t('notFound.back')}
      </StatusShellLink>
    </StatusShell>
  );
}
