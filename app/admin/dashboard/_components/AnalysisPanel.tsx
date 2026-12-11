'use client';

import { Tooltip } from '@mantine/core';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { FormSelect } from '@/src/components/form/Select';
import { FormMultiSelect } from '@/src/components/form/MultiSelect';
import { FormButton } from '@/src/components/form/Button';
import { UtilsCard } from '@/src/components/utils/Card';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import type { SummaryField } from './summaryModel';

export const MAX_GROUP_BY = 3;

const ROLE_KEYS_BY_SIZE: Record<number, string[]> = {
  1: ['dashboard.builder.roles.rows'],
  2: ['dashboard.builder.roles.rows', 'dashboard.builder.roles.colors'],
  3: ['dashboard.builder.roles.groups', 'dashboard.builder.roles.rows', 'dashboard.builder.roles.colors'],
};

type AnalysisPanelProps = {
  fields: SummaryField[];
  groupFields: SummaryField[];
  onGroupByChange: (paths: string[]) => void;
  filters: Record<string, string[]>;
  onFiltersChange: (filters: Record<string, string[]>) => void;
  activeFilterCount: number;
};

export function AnalysisPanel({ fields, groupFields, onGroupByChange, filters, onFiltersChange, activeFilterCount }: AnalysisPanelProps) {
  const { t } = useTranslation();

  const groupPaths = groupFields.map(field => field.path);
  const availableFields = fields.filter(field => !groupPaths.includes(field.path));
  const roleKeys = ROLE_KEYS_BY_SIZE[groupFields.length] ?? [];

  function moveUp(index: number) {
    const next = [...groupPaths];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    onGroupByChange(next);
  }

  return (
    <UtilsCard
      noPadding
      className="flex flex-col divide-y divide-gray-100 lg:sticky lg:top-4 dark:divide-neutral-800"
    >
      <div className="flex flex-col gap-2.5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-500 dark:text-gray-400">
            {t('dashboard.builder.groupBy')}
          </span>

          <Tooltip
            label={t('dashboard.builder.groupByDescription')}
            multiline
            w={240}
            withArrow
          >
            <span
              tabIndex={0}
              aria-label={t('dashboard.builder.groupByDescription')}
              className="text-gray-400 dark:text-gray-500"
            >
              <Icon
                icon="lucide:info"
                className="w-3.5 h-3.5"
              />
            </span>
          </Tooltip>
        </div>

        <ol className="flex flex-col gap-1">
          <UtilsFor
            each={groupFields}
            eachKey={({ item }) => item.path}
          >
            {({ item, index }) => (
              <li className="flex items-center gap-2 py-1.5 pl-2 pr-1 rounded-sm bg-gray-50 transition-colors hover:bg-gray-100 dark:bg-neutral-800/60 dark:hover:bg-neutral-800">
                <span className="flex items-center justify-center w-5 h-5 rounded-[3px] bg-primary-50 font-mono text-[10.5px] font-semibold text-primary-700 shrink-0 dark:bg-primary-500/15 dark:text-primary-200">
                  {index + 1}
                </span>

                <span className="flex flex-col flex-1 min-w-0">
                  <span
                    title={item.label}
                    className="text-[13px] font-medium leading-tight text-gray-800 truncate dark:text-gray-200"
                  >
                    {item.label}
                  </span>

                  <span className="text-[11px] leading-tight text-gray-400 dark:text-gray-500">
                    {t(roleKeys[index] ?? '')}
                  </span>
                </span>

                <UtilsIf condition={index > 0}>
                  {() => (
                    <FormButton
                      variant="subtle"
                      color="gray"
                      size="compact-xs"
                      icon="lucide:arrow-up"
                      tooltip={t('dashboard.builder.moveUp')}
                      onClick={() => moveUp(index)}
                    />
                  )}
                </UtilsIf>

                <FormButton
                  variant="subtle"
                  color="gray"
                  size="compact-xs"
                  icon="lucide:x"
                  tooltip={t('dashboard.builder.remove')}
                  onClick={() => onGroupByChange(groupPaths.filter(path => path !== item.path))}
                />
              </li>
            )}
          </UtilsFor>
        </ol>

        <UtilsIf condition={groupFields.length < MAX_GROUP_BY && availableFields.length > 0}>
          {() => (
            <FormSelect
              aria-label={t('dashboard.builder.addField')}
              placeholder={t('dashboard.builder.addField')}
              data={availableFields}
              valueField="path"
              labelField="label"
              value={null}
              onChange={path => path && onGroupByChange([...groupPaths, path])}
              leftSection={(
                <Icon
                  icon="lucide:plus"
                  className="w-3.5 h-3.5"
                />
              )}
              size="sm"
            />
          )}
        </UtilsIf>
      </div>

      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2 h-6">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-gray-500 dark:text-gray-400">
            {t('dashboard.builder.filters')}

            <UtilsIf condition={activeFilterCount > 0}>
              {() => (
                <span className="flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-primary-600 font-mono text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </UtilsIf>
          </span>

          <UtilsIf condition={activeFilterCount > 0}>
            {() => (
              <FormButton
                variant="subtle"
                size="compact-xs"
                onClick={() => onFiltersChange({})}
              >
                {t('dashboard.builder.clearFilters')}
              </FormButton>
            )}
          </UtilsIf>
        </div>

        <UtilsFor
          each={fields}
          eachKey={({ item }) => item.path}
        >
          {({ item }) => (
            <FormMultiSelect
              label={item.label}
              placeholder={(filters[item.path] ?? []).length > 0 ? undefined : t('dashboard.builder.filterPlaceholder')}
              data={item.items}
              valueField="label"
              labelField="label"
              value={filters[item.path] ?? []}
              onChange={values => onFiltersChange({ ...filters, [item.path]: values })}
              size="sm"
              searchable
            />
          )}
        </UtilsFor>
      </div>
    </UtilsCard>
  );
}
