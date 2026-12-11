import { UtilsIf } from '@/src/components/utils/If';

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-4 pb-6 border-b border-gray-200 sm:flex-row sm:items-end sm:justify-between dark:border-neutral-800">
      <div className="flex flex-col gap-1.5 min-w-0">
        <UtilsIf condition={!!eyebrow}>
          {() => (
            <span className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-secondary-700 dark:text-secondary-300">
              <span className="w-1.5 h-1.5 bg-secondary-500" />

              {eyebrow}
            </span>
          )}
        </UtilsIf>

        <h1 className="font-serif text-[28px] leading-tight font-semibold text-gray-900 dark:text-gray-50">
          {title}
        </h1>

        <UtilsIf condition={!!subtitle}>
          {() => (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {subtitle}
            </p>
          )}
        </UtilsIf>
      </div>

      <UtilsIf condition={!!actions}>
        {() => (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </UtilsIf>
    </header>
  );
}
