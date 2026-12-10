'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center text-gray-500">
      <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        {t('notFound.title')}
      </p>

      <p className="text-sm">
        {t('notFound.description')}
      </p>

      <Link
        href="/"
        className="text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline"
      >
        {t('notFound.back')}
      </Link>
    </main>
  );
}
