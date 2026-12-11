'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsLoader } from '@/src/components/utils/Loader';
import { FormSegmentedControl } from '@/src/components/form/SegmentedControl';
import { useQueryParamState } from '@/src/utils/hooks';
import { getUsersService, GET_USERS_KEY } from '@/src/resources/user/services/getUsers';
import { EUserStatus } from '@/src/resources/user/enums/UserStatus';
import { UsersSection } from './_components/UsersSection';
import { PendingUsersSection } from './_components/PendingUsersSection';
import { parseUsersTab, type UsersTab } from './_components/usersTab';

export function AdminUsersView({ currentUserId, initialTab }: { currentUserId: number; initialTab: UsersTab }) {
  const { t } = useTranslation();
  const [tab, setTab] = useQueryParamState<string>('tab', initialTab);
  const activeTab = parseUsersTab(tab);

  const { data: pendingUsersData } = useQuery({
    queryKey: GET_USERS_KEY(EUserStatus.PENDING),
    queryFn: ({ signal }) => getUsersService({ signal, query: { status: EUserStatus.PENDING } }),
    refetchOnMount: false,
  });

  const pendingCount = pendingUsersData?.data.length ?? 0;

  useEffect(() => {
    if (tab !== activeTab) setTab(activeTab);
  }, [tab, activeTab]);

  return (
    <main className="flex flex-col flex-1 gap-6 px-4 py-4 sm:px-5 sm:py-6 lg:px-6 lg:py-8">
      <PageHeader
        eyebrow={t('nav.adminSection')}
        title={t('admin.users.page.title')}
        subtitle={t('admin.users.page.subtitle')}
      />

      <FormSegmentedControl
        value={activeTab}
        onChange={value => setTab(value)}
        data={[
          { value: 'users', label: t('admin.users.tabs.users') },
          { value: 'pending', label: pendingCount > 0 ? `${t('admin.users.tabs.pending')} (${pendingCount})` : t('admin.users.tabs.pending') },
        ]}
        className="self-start"
      />

      <UtilsFor
        each={[
          { key: 'users', content: () => <UsersSection currentUserId={currentUserId} /> },
          { key: 'pending', content: () => <PendingUsersSection /> },
        ]}
        eachKey={({ item }) => item.key}
      >
        {({ item }) => (
          <UtilsLoader show={item.key === activeTab}>
            {item.content}
          </UtilsLoader>
        )}
      </UtilsFor>
    </main>
  );
}
