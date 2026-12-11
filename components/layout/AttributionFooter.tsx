'use client';

import { useTranslation } from 'react-i18next';

const AUTHOR_LINKEDIN_URL = 'https://www.linkedin.com/in/vin%C3%ADcius-nol%C3%AAto-de-ara%C3%BAjo/';

export function AttributionFooter() {
  const { t } = useTranslation();

  return (
    <footer className="flex items-center justify-center shrink-0 h-16 px-6 text-xs text-gray-500 border-t border-gray-200 bg-white/70 dark:text-gray-500 dark:border-neutral-800 dark:bg-neutral-950/70">
      <span>
        {t('footer.createdBy')}
        {' '}
        <a
          href={AUTHOR_LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-gray-800 dark:hover:text-gray-300"
        >
          Vinícius Nolêto de Araújo
        </a>
      </span>
    </footer>
  );
}
