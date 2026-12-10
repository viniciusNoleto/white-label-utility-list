'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FormButton } from '@/src/components/form/Button';

/**
 * Fronteira de erro das rotas (convenção do App Router). Antes não existia: um erro
 * de renderização mostrava a tela padrão do Next. O `digest` liga o que o usuário vê
 * à linha correspondente no log do servidor (`make logs`).
 */
export default function RouteError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error('[route-error]', error.digest ?? '', error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center text-gray-500">
      <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        {t('errorBoundary.title')}
      </p>

      <p className="text-sm">
        {t('errorBoundary.description')}
      </p>

      <FormButton
        color="primary"
        onClick={() => unstable_retry()}
      >
        {t('errorBoundary.retry')}
      </FormButton>
    </main>
  );
}
