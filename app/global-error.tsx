'use client';

import { useEffect } from 'react';

/**
 * Último recurso: erro no próprio layout raiz (onde os providers — tema, i18n — não
 * estão disponíveis). Por isso é HTML puro e com texto fixo.
 */
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    console.error('[global-error]', error.digest ?? '', error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100dvh', gap: 16 }}>
        <p>
          Algo deu errado. / Something went wrong.
        </p>

        <button
          type="button"
          onClick={() => unstable_retry()}
        >
          Tentar novamente / Try again
        </button>
      </body>
    </html>
  );
}
