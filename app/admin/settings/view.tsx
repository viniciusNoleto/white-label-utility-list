'use client';

import { lazy, useEffect } from 'react';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { FormSegmentedControl } from '@/src/components/form/SegmentedControl';
import { UtilsLoader } from '@/src/components/utils/Loader';
import { UtilsFor } from '@/src/components/utils/For';
import { useQueryParamState } from '@/src/utils/hooks';
import { parseSettingsTab, type SettingsTab } from './_components/settingsTab';

const SECTION_LOADER_FALLBACK = (
  <div className="flex items-center justify-center p-12">
    <Icon
      icon="svg-spinners:bars-scale-fade"
      className="w-10 h-10 text-primary-600 dark:text-primary-400"
    />
  </div>
);

const FieldsSection = lazy(() => import('./_components/FieldsSection').then(m => ({ default: m.FieldsSection })));
const ColumnsSection = lazy(() => import('./_components/ColumnsSection').then(m => ({ default: m.ColumnsSection })));
const ListsSection = lazy(() => import('./_components/ListsSection').then(m => ({ default: m.ListsSection })));
const ObjectsSection = lazy(() => import('./_components/ObjectsSection').then(m => ({ default: m.ObjectsSection })));

const TABS: { value: SettingsTab; labelKey: string }[] = [
  { value: 'fields', labelKey: 'admin.settings.tabs.fields' },
  { value: 'columns', labelKey: 'admin.settings.tabs.columns' },
  { value: 'lists', labelKey: 'admin.settings.tabs.lists' },
  { value: 'objects', labelKey: 'admin.settings.tabs.objects' },
];

export function AdminSettingsView({ initialTab }: { initialTab: SettingsTab }) {
  const { t } = useTranslation();
  const [tab, setTab] = useQueryParamState<string>('tab', initialTab);
  const activeTab = parseSettingsTab(tab);

  useEffect(() => {
    if (tab !== activeTab) setTab(activeTab);
  }, [tab, activeTab]);

  return (
    <main className="flex flex-col flex-1 gap-6 px-4 py-4 sm:px-5 sm:py-6 lg:px-6 lg:py-8">
      <PageHeader
        eyebrow={t('nav.adminSection')}
        title={t('admin.settings.page.title')}
        subtitle={t('admin.settings.page.subtitle')}
      />

      <FormSegmentedControl
        value={activeTab}
        onChange={value => setTab(value)}
        data={TABS.map(item => ({ value: item.value, label: t(item.labelKey) }))}
        className="self-start"
      />

      <UtilsFor
        each={[
          { key: 'fields', content: () => <FieldsSection /> },
          { key: 'columns', content: () => <ColumnsSection /> },
          { key: 'lists', content: () => <ListsSection /> },
          { key: 'objects', content: () => <ObjectsSection /> },
        ]}
      >
        {({ item }) => (
          <UtilsLoader
            show={item.key === activeTab}
            fallback={SECTION_LOADER_FALLBACK}
          >
            {item.content}
          </UtilsLoader>
        )}
      </UtilsFor>
    </main>
  );
}
