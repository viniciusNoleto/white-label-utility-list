'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import { cn } from '@/src/libs/utils';
import type { IAuthUser } from '@/src/resources/auth/models/AuthUser';
import { BRAND_NAME } from '@/src/shared/constants/brand';

type NavItem = { href: string; icon: string; labelKey: string };

const REVEAL_ON_EXPAND = 'transition-opacity duration-200 lg:opacity-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100';

const RECORD_NAV_ITEMS: NavItem[] = [
  { href: '/list', icon: 'lucide:folder-open', labelKey: 'nav.list' },
];

const ANALYTICS_NAV_ITEMS: NavItem[] = [
  { href: '/admin/dashboard', icon: 'lucide:chart-bar-stacked', labelKey: 'nav.dashboard' },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: '/admin/users', icon: 'lucide:users', labelKey: 'nav.users' },
  { href: '/admin/settings', icon: 'lucide:sliders-horizontal', labelKey: 'nav.settings' },
];

export function AppSidebar({ user, open, onClose }: { user: IAuthUser; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-neutral-950/40 backdrop-blur-[2px] transition-opacity lg:hidden',
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
        onClick={onClose}
       />

      <div
        aria-hidden
        className="hidden lg:block w-16 shrink-0"
       />

      <aside
        className={cn(
          'group fixed inset-y-0 left-0 z-50 flex flex-col w-64 overflow-hidden whitespace-nowrap bg-white text-gray-700 border-r border-gray-200 transition-[width,translate,box-shadow] dark:bg-neutral-900 dark:text-gray-300 dark:border-neutral-800 duration-200 ease-in-out lg:w-16 lg:hover:w-64 lg:hover:shadow-xl lg:has-[:focus-visible]:w-64 lg:has-[:focus-visible]:shadow-xl',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex items-center justify-between gap-2 h-16 px-4 border-b border-gray-200 dark:border-neutral-800">
          <Link
            href="/list"
            onClick={onClose}
            className="flex items-center gap-3 min-w-0"
          >
            <Image
              src="/logo.svg"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 shrink-0"
            />

            <span className={cn('font-semibold text-[15px] tracking-tight text-gray-900 truncate dark:text-gray-100', REVEAL_ON_EXPAND)}>
              {BRAND_NAME}
            </span>
          </Link>

          <button
            type="button"
            aria-label={t('common.actions.close')}
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 rounded-sm text-gray-500 hover:bg-gray-100 lg:hidden dark:text-gray-400 dark:hover:bg-neutral-800"
          >
            <Icon
              icon="lucide:x"
              className="w-4 h-4"
            />
          </button>
        </div>

        <nav className="flex flex-col gap-6 px-3 py-6 overflow-x-hidden overflow-y-auto">
          <SidebarGroup
            title={t('nav.recordsSection')}
            items={RECORD_NAV_ITEMS}
            onNavigate={onClose}
          />

          <UtilsIf condition={user.role === 'admin'}>
            {() => (
              <>
                <SidebarGroup
                  title={t('nav.analyticsSection')}
                  items={ANALYTICS_NAV_ITEMS}
                  onNavigate={onClose}
                />

                <SidebarGroup
                  title={t('nav.adminSection')}
                  items={ADMIN_NAV_ITEMS}
                  onNavigate={onClose}
                />
              </>
            )}
          </UtilsIf>
        </nav>

        <div className="mt-auto flex items-center shrink-0 gap-3 h-16 px-3.5 border-t border-gray-200 dark:border-neutral-800">
          <span className="flex items-center justify-center shrink-0 w-9 h-9 rounded-sm bg-primary-50 font-mono text-xs font-medium text-primary-700 dark:bg-primary-500/15 dark:text-primary-200">
            {initials}
          </span>

          <div className={cn('flex flex-col min-w-0', REVEAL_ON_EXPAND)}>
            <span className="text-sm font-medium text-gray-900 truncate dark:text-gray-100">
              {user.name}
            </span>

            <span className="text-[11.5px] text-gray-500 truncate dark:text-gray-400">
              {user.email}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarGroup({ title, items, onNavigate }: { title: string; items: NavItem[]; onNavigate: () => void }) {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-1">
      <div className="merge-children items-center pb-1.5">
        <span
          aria-hidden
          className="hidden h-[3px] rounded-full bg-gray-200 transition-opacity duration-200 lg:block lg:group-hover:opacity-0 lg:group-has-[:focus-visible]:opacity-0 dark:bg-neutral-700"
        />

        <span className={cn('px-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-gray-400 truncate dark:text-gray-500', REVEAL_ON_EXPAND)}>
          {title}
        </span>
      </div>

      <UtilsFor
        each={items}
        eachKey={({ item }) => item.href}
      >
        {({ item }) => {
          const active = pathname.startsWith(item.href);

          return (
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-colors',
                active
                  ? 'bg-primary-50 text-primary-700 before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r-sm before:bg-primary-500 dark:bg-primary-500/15 dark:text-primary-200 dark:before:bg-primary-300'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-neutral-800 dark:hover:text-gray-100',
              )}
            >
              <Icon
                icon={item.icon}
                className="w-4 h-4 shrink-0"
              />

              <span className={cn('truncate', REVEAL_ON_EXPAND)}>
                {t(item.labelKey)}
              </span>
            </Link>
          );
        }}
      </UtilsFor>
    </div>
  );
}
