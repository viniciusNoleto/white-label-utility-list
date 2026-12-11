'use client';

import { LanguageSwitcher } from '@/src/components/utils/LanguageSwitcher';
import { ColorSchemeToggle } from '@/src/components/utils/ColorSchemeToggle';
import { AttributionFooter } from '@/src/components/layout/AttributionFooter';

export function AuthFormShell({ eyebrow, title, subtitle, children }: { eyebrow?: string; title?: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col flex-1">
      <div className="flex items-center justify-end gap-2 px-6 pt-6 lg:px-10">
        <LanguageSwitcher />

        <ColorSchemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center px-6 py-10 lg:px-10">
        <div className="flex flex-col gap-7 w-full max-w-[420px] p-8 rounded-md bg-white border border-gray-200 shadow-[0_1px_2px_rgb(15_32_55/0.04),0_12px_32px_-12px_rgb(15_32_55/0.18)] animate-file-enter dark:bg-neutral-900 dark:border-neutral-800 dark:shadow-none sm:p-10">
          <AuthFormShellHeader
            eyebrow={eyebrow}
            title={title}
            subtitle={subtitle}
          />

          {children}
        </div>
      </main>

      <AttributionFooter />
    </section>
  );
}

function AuthFormShellHeader({ eyebrow, title, subtitle }: { eyebrow?: string; title?: string; subtitle?: string }) {
  if (!title) return null;

  return (
    <header className="flex flex-col gap-2 pb-6 border-b border-gray-200 dark:border-neutral-800">
      <span className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-secondary-700 dark:text-secondary-300">
        <span className="w-1.5 h-1.5 bg-secondary-500" />

        {eyebrow}
      </span>

      <h1 className="font-serif text-[28px] leading-tight font-semibold text-gray-900 dark:text-gray-50">
        {title}
      </h1>

      <p className="text-sm text-gray-500 dark:text-gray-400">
        {subtitle}
      </p>
    </header>
  );
}
