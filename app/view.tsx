'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { AttributionFooter } from '@/src/components/layout/AttributionFooter';
import { ArchivePanel } from '@/src/components/layout/ArchivePanel';

export function HomeView() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
      <ArchivePanel
        wide
        headlineAs="h1"
        className="flex-1"
      >
        <div className="flex flex-col gap-3 pt-4 sm:flex-row">
          <Link
            href="/auth/login"
            className="inline-flex items-center justify-center h-11 px-7 rounded-sm bg-white text-primary-900 text-sm font-semibold transition hover:bg-primary-50 active:translate-y-px"
          >
            {t('home.ctaPrimary')}
          </Link>

          <Link
            href="/auth/register"
            className="inline-flex items-center justify-center h-11 px-7 rounded-sm border border-white/30 text-white text-sm font-semibold transition hover:bg-white/10 active:translate-y-px"
          >
            {t('home.ctaSecondary')}
          </Link>
        </div>
      </ArchivePanel>

      <AttributionFooter />
    </div>
  );
}
