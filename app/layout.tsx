import type { Metadata } from 'next';
import { ColorSchemeScript } from '@mantine/core';
import { Providers } from './providers';
import { BRAND_DESCRIPTION, BRAND_NAME } from '@/src/shared/constants/brand';
import './globals.css';

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: BRAND_DESCRIPTION,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `lang` inicial; o idioma escolhido pelo usuário é aplicado no client (libs/i18n.ts).
    <html
      lang="pt-BR"
      className="h-full"
      suppressHydrationWarning
    >
      <head>
        <ColorSchemeScript defaultColorScheme="auto" />
      </head>

      <body className="h-dvh flex flex-col font-sans overflow-hidden">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
