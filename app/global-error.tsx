'use client';

import { useEffect } from 'react';
import { PRIMARY_COLOR, SECONDARY_COLOR } from '@/src/shared/constants/colors';

// Erro no layout raiz: sem providers (tema, i18n) nem CSS global, por isso estilos inline e texto fixo.
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    console.error('[global-error]', error.digest ?? '', error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          boxSizing: 'border-box',
          background: '#f5f4f0',
          backgroundImage: 'linear-gradient(to right, rgb(15 32 55 / 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgb(15 32 55 / 0.035) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          color: '#1f2937',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <main
          style={{
            width: '100%',
            maxWidth: 460,
            padding: 40,
            boxSizing: 'border-box',
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderTop: `3px solid ${SECONDARY_COLOR}`,
            borderRadius: 6,
            boxShadow: '0 1px 2px rgb(15 32 55 / 0.04), 0 12px 32px -12px rgb(15 32 55 / 0.18)',
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily: 'ui-monospace, monospace',
              fontSize: 11,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: SECONDARY_COLOR,
            }}
          >
            Falha no sistema · System failure
          </p>

          <h1 style={{ margin: '8px 0', fontFamily: 'Georgia, serif', fontSize: 28, lineHeight: 1.2, color: '#111827' }}>
            Algo deu errado.
          </h1>

          <p style={{ margin: 0, paddingBottom: 24, borderBottom: '1px solid #e5e7eb', fontSize: 14, color: '#6b7280' }}>
            Something went wrong. Recarregue a página ou entre em contato com o suporte.
          </p>

          <button
            type="button"
            onClick={() => unstable_retry()}
            style={{
              width: '100%',
              height: 42,
              marginTop: 28,
              border: 0,
              borderRadius: 4,
              background: PRIMARY_COLOR,
              color: '#fff',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Tentar novamente / Try again
          </button>
        </main>
      </body>
    </html>
  );
}
