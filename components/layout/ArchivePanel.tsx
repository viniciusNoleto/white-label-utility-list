'use client';

import Image from 'next/image';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { UtilsFor } from '@/src/components/utils/For';
import { cn } from '@/src/libs/utils';
import { BRAND_NAME } from '@/src/shared/constants/brand';

const FACTS = [
  { icon: 'lucide:shield-check', labelKey: 'archive.facts.approval' },
  { icon: 'lucide:lock-keyhole', labelKey: 'archive.facts.session' },
  { icon: 'lucide:file-spreadsheet', labelKey: 'archive.facts.export' },
];

export function ArchivePanel({ className, children, wide = false, headlineAs: Headline = 'p' }: { className?: string; children?: React.ReactNode; wide?: boolean; headlineAs?: 'h1' | 'p' }) {
  const { t } = useTranslation();

  return (
    <aside
      className={cn(
        'relative isolate flex flex-col overflow-hidden bg-primary-900 text-white',
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 ledger-ruled"
       />

      <div
        aria-hidden
        className="absolute -right-40 -top-40 -z-10 h-[520px] w-[520px] rounded-full bg-primary-600/30 blur-3xl"
       />

      <div className="flex items-center gap-3 px-8 pt-8 lg:px-14 lg:pt-12">
        <Image
          src="/logo.svg"
          alt=""
          width={40}
          height={40}
          className="w-10 h-10 shrink-0 ring-1 ring-white/15 rounded-[9px]"
        />

        <div className="flex flex-col leading-tight">
          <span className="font-semibold text-[15px] tracking-tight">
            {BRAND_NAME}
          </span>

          <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary-200/80">
            {t('archive.eyebrow')}
          </span>
        </div>
      </div>

      <div
        className={cn(
          'flex flex-col gap-10 px-8 py-10 lg:flex-1 lg:justify-center lg:px-14 lg:py-12',
          wide && 'lg:flex-row lg:items-center lg:justify-between lg:gap-16',
        )}
      >
        <div className="flex flex-col gap-4 max-w-lg">
          <Headline className="font-serif text-[30px] leading-[1.15] font-semibold tracking-tight text-balance lg:text-[44px]">
            {t('archive.headline')}
          </Headline>

          <p className="hidden text-[15px] leading-relaxed text-primary-100/80 sm:block">
            {t('archive.description')}
          </p>

          {children}
        </div>

        <ArchiveIllustration className="hidden lg:block" />
      </div>

      <ul className="hidden flex-wrap gap-x-8 gap-y-3 px-8 pb-10 lg:flex lg:px-14 lg:pb-12">
        <UtilsFor
          each={FACTS}
          eachKey={({ item }) => item.labelKey}
        >
          {({ item }) => (
            <li className="flex items-center gap-2 text-[13px] text-primary-100/85">
              <Icon
                icon={item.icon}
                className="w-4 h-4 text-secondary-300"
              />

              {t(item.labelKey)}
            </li>
          )}
        </UtilsFor>
      </ul>
    </aside>
  );
}

const FOLDER_TABS = [
  { label: 'A–F', offset: 'left-[6%]', depth: 'top-0', tone: 'bg-primary-200' },
  { label: 'G–M', offset: 'left-[30%]', depth: 'top-3', tone: 'bg-primary-100' },
  { label: 'N–Z', offset: 'left-[54%]', depth: 'top-6', tone: 'bg-primary-50' },
];

const LEDGER_ROWS = [
  { widths: ['w-[62%]', 'w-[40%]'], status: 'bg-emerald-500' },
  { widths: ['w-[48%]', 'w-[55%]'], status: 'bg-secondary-400' },
  { widths: ['w-[70%]', 'w-[32%]'], status: 'bg-emerald-500' },
  { widths: ['w-[54%]', 'w-[46%]'], status: 'bg-primary-400' },
  { widths: ['w-[40%]', 'w-[60%]'], status: 'bg-emerald-500' },
];

function ArchiveIllustration({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('relative w-full max-w-[520px] h-[300px] select-none', className)}
    >
      <UtilsFor
        each={FOLDER_TABS}
        eachKey={({ item }) => item.label}
      >
        {({ item, index }) => (
          <div
            className={cn('absolute inset-x-0 bottom-0 animate-file-enter', item.depth)}
            style={{ animationDelay: `${120 + index * 110}ms` }}
          >
            <span
              className={cn(
                'absolute -top-6 h-7 w-[26%] rounded-t-md px-3 pt-1 font-mono text-[11px] font-medium text-primary-800',
                item.offset,
                item.tone,
              )}
            >
              {item.label}
            </span>

            <div className={cn('h-full rounded-md shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.45)]', item.tone)} />
          </div>
        )}
      </UtilsFor>

      <div
        className="absolute inset-x-4 top-12 bottom-0 flex flex-col rounded-t-md bg-white shadow-[0_-10px_30px_-10px_rgb(0_0_0/0.5)] animate-file-enter"
        style={{ animationDelay: '480ms' }}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-gray-200">
          <span className="h-2 w-28 rounded-full bg-primary-800/80" />

          <span className="font-mono text-[10.5px] tracking-wider text-gray-400">
            Nº
            {' '}
            0001—0005
          </span>
        </div>

        <ul className="flex flex-col px-5">
          <UtilsFor
            each={LEDGER_ROWS}
            eachKey={({ index }) => index}
          >
            {({ item, index }) => (
              <li className="flex items-center gap-4 py-2.5 border-b border-dashed border-gray-200 last:border-b-0">
                <span className="w-6 font-mono text-[11px] text-gray-400 tabular">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <span className="flex flex-1 items-center gap-3">
                  <span className={cn('h-1.5 rounded-full bg-gray-300', item.widths[0])} />

                  <span className={cn('h-1.5 rounded-full bg-gray-200', item.widths[1])} />
                </span>

                <span className={cn('w-2 h-2 rounded-full', item.status)} />
              </li>
            )}
          </UtilsFor>
        </ul>
      </div>

      <span className="absolute -right-7 top-0 z-10 flex items-center justify-center w-16 h-16 rounded-full border-2 border-secondary-500/80 text-secondary-600 bg-white shadow-md">
        <Icon
          icon="lucide:stamp"
          className="w-6 h-6"
        />
      </span>
    </div>
  );
}
