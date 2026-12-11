'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { FormButton } from '@/src/components/form/Button';
import { LanguageSwitcher } from '@/src/components/utils/LanguageSwitcher';
import { ColorSchemeToggle } from '@/src/components/utils/ColorSchemeToggle';
import { useLogoutLogicData } from '@/src/resources/auth/logics/Logout';
import type { IAuthUser } from '@/src/resources/auth/models/AuthUser';
import { BRAND_NAME } from '@/src/shared/constants/brand';

const SECTION_LABEL_KEYS: { prefix: string; labelKey: string }[] = [
  { prefix: '/list', labelKey: 'nav.list' },
  { prefix: '/admin/users', labelKey: 'nav.users' },
  { prefix: '/admin/settings', labelKey: 'nav.settings' },
];

export function AppHeader({ user, onMenuClick }: { user: IAuthUser; onMenuClick: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();

  const sectionLabelKey = SECTION_LABEL_KEYS.find(item => pathname.startsWith(item.prefix))?.labelKey;

  const {
    logoutMutation: { mutate: logout, isPending: logoutIsPending },
  } = useLogoutLogicData({
    onSuccess: () => {
      router.push('/auth/login');
      router.refresh();
    },
  });

  return (
    <header className="flex items-center justify-between shrink-0 gap-4 h-16 px-4 border-b border-gray-200 bg-white sm:px-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center gap-3 min-w-0">
        <FormButton
          variant="subtle"
          color="gray"
          icon="lucide:menu"
          tooltip={t('header.menu')}
          onClick={onMenuClick}
          className="px-2.5! lg:hidden!"
        />

        <span className="flex items-center gap-2 min-w-0 text-sm text-gray-500 dark:text-gray-400">
          <span className="hidden truncate md:inline">
            {BRAND_NAME}
          </span>

          <Icon
            icon="lucide:chevron-right"
            className="hidden w-3.5 h-3.5 shrink-0 text-gray-400 md:block"
          />

          <span className="font-medium text-gray-900 truncate dark:text-gray-100">
            {sectionLabelKey ? t(sectionLabelKey) : ''}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <span className="hidden max-w-48 truncate pr-3 mr-1 text-sm text-gray-600 border-r border-gray-200 sm:inline dark:border-neutral-800 dark:text-gray-400">
          {user.name}
        </span>

        <div className="hidden sm:block">
          <LanguageSwitcher />
        </div>

        <ColorSchemeToggle />

        <FormButton
          variant="default"
          color="gray"
          leftIcon="lucide:log-out"
          loading={logoutIsPending}
          onClick={() => logout()}
        >
          {t('header.logout')}
        </FormButton>
      </div>
    </header>
  );
}
