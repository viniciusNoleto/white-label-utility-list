'use client';

import Link from 'next/link';
import { LanguageSwitcher } from '@/src/components/utils/LanguageSwitcher';
import { ColorSchemeToggle } from '@/src/components/utils/ColorSchemeToggle';
import { AttributionFooter } from '@/src/components/layout/AttributionFooter';

export function StatusShell({ code, eyebrow, title, subtitle, children }: { code: string; eyebrow: string; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col flex-1 min-h-0 overflow-y-auto paper-grid">
      <div className="flex items-center justify-end gap-2 px-6 pt-6 lg:px-10">
        <LanguageSwitcher />

        <ColorSchemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center px-6 py-10 lg:px-10">
        <div className="relative flex flex-col gap-7 w-full max-w-[460px] p-8 rounded-md bg-white border border-gray-200 shadow-[0_1px_2px_rgb(15_32_55/0.04),0_12px_32px_-12px_rgb(15_32_55/0.18)] animate-file-enter dark:bg-neutral-900 dark:border-neutral-800 dark:shadow-none sm:p-10">
          <span className="absolute -top-px left-8 h-[3px] w-14 bg-secondary-500 sm:left-10" />

          <header className="flex flex-col gap-2 pb-6 border-b border-gray-200 dark:border-neutral-800">
            <div className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-secondary-700 dark:text-secondary-300">
                <span className="w-1.5 h-1.5 bg-secondary-500" />

                {eyebrow}
              </span>

              <span className="font-mono text-[11px] tracking-wider text-gray-400 tabular dark:text-gray-500">
                Nº
                {' '}
                {code}
              </span>
            </div>

            <h1 className="font-serif text-[28px] leading-tight font-semibold text-balance text-gray-900 dark:text-gray-50">
              {title}
            </h1>

            <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
              {subtitle}
            </p>
          </header>

          {children}
        </div>
      </main>

      <AttributionFooter />
    </section>
  );
}

export function StatusShellLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center h-[42px] px-5 rounded-sm border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 active:translate-y-px dark:border-neutral-700 dark:text-gray-200 dark:hover:bg-neutral-800"
    >
      {children}
    </Link>
  );
}
