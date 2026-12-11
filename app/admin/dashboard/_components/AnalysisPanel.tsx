'use client';

import { Tooltip } from '@mantine/core';
import { Icon } from '@iconify/react';
import { useTranslation } from 'react-i18next';
import { FormSelect } from '@/src/components/form/Select';
import { FormMultiSelect } from '@/src/components/form/MultiSelect';
import { FormSegmentedControl } from '@/src/components/form/SegmentedControl';
import { FormButton } from '@/src/components/form/Button';
import { UtilsCard } from '@/src/components/utils/Card';
import { UtilsFor } from '@/src/components/utils/For';
import { UtilsIf } from '@/src/components/utils/If';
import type { ESummaryDateGranularity } from '@/src/resources/list-record/enums/SummaryDateGranularity';
import { createSummaryFilterRow, getSummaryPath, SUMMARY_GRANULARITIES, type SummaryField, type SummaryFilterRow } from './summaryModel';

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
  filterRows: { row: SummaryFilterRow; field: SummaryField | null }[];
  filterOptions: Record<string, { value: string; label: string }[]>;
  onFilterRowsChange: (rows: SummaryFilterRow[]) => void;
  activeFilterCount: number;
};

export function AnalysisPanel({ fields, groupFields, onGroupByChange, filterRows, filterOptions, onFilterRowsChange, activeFilterCount }: AnalysisPanelProps) {
  const { t } = useTranslation();

  const groupPaths = groupFields.map(field => field.path);
  const groupFieldPaths = groupFields.map(field => field.fieldPath);
  const availableFields = fields.filter(field => !groupFieldPaths.includes(field.fieldPath));
  const roleKeys = ROLE_KEYS_BY_SIZE[groupFields.length] ?? [];
  const granularityOptions = SUMMARY_GRANULARITIES.map(value => ({ value, label: t(`dashboard.builder.granularity.${value}`) }));
  const rows = filterRows.map(({ row }) => row);

  function moveUp(index: number) {
    const next = [...groupPaths];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    onGroupByChange(next);
  }

  function addGroupField(fieldPath: string | null) {
    const field = fields.find(item => item.fieldPath === fieldPath);
    if (field) onGroupByChange([...groupPaths, getSummaryPath(field)]);
  }

  function changeGroupGranularity(index: number, granularity: string) {
    onGroupByChange(groupPaths.map((path, position) => position === index ? getSummaryPath(groupFields[index], granularity as `${ESummaryDateGranularity}`) : path));
  }

  function updateFilterRow(id: string, changes: Partial<SummaryFilterRow>) {
    onFilterRowsChange(rows.map(row => row.id === id ? { ...row, ...changes } : row));
  }

  function changeFilterField(id: string, fieldPath: string | null) {
    const field = fields.find(item => item.fieldPath === fieldPath);
    updateFilterRow(id, { path: field ? getSummaryPath(field) : '', values: [] });
  }

  function filterFieldOptions(rowId: string) {
    const usedElsewhere = filterRows.filter(({ row, field }) => row.id !== rowId && field).map(({ field }) => field!.fieldPath);

    return fields.map(field => ({ value: field.fieldPath, label: field.fieldLabel, disabled: usedElsewhere.includes(field.fieldPath) }));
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
            eachKey={({ item }) => item.fieldPath}
          >
            {({ item, index }) => (
              <li className="flex flex-col gap-1.5 py-1.5 pl-2 pr-1 rounded-sm bg-gray-50 transition-colors hover:bg-gray-100 dark:bg-neutral-800/60 dark:hover:bg-neutral-800">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-[3px] bg-primary-50 font-mono text-[10.5px] font-semibold text-primary-700 shrink-0 dark:bg-primary-500/15 dark:text-primary-200">
                    {index + 1}
                  </span>

                  <span className="flex flex-col flex-1 min-w-0">
                    <span
                      title={item.fieldLabel}
                      className="text-[13px] font-medium leading-tight text-gray-800 truncate dark:text-gray-200"
                    >
                      {item.fieldLabel}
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
                </div>

                <UtilsIf condition={item.date}>
                  {() => (
                    <FormSegmentedControl
                      aria-label={t('dashboard.builder.granularity.label')}
                      size="xs"
                      fullWidth
                      data={granularityOptions}
                      value={item.granularity ?? ''}
                      onChange={value => changeGroupGranularity(index, value)}
                      className="ml-7"
                    />
                  )}
                </UtilsIf>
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
              valueField="fieldPath"
              labelField="fieldLabel"
              value={null}
              onChange={addGroupField}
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

      <div className="flex flex-col gap-2.5 p-4">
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

          <UtilsIf condition={rows.length > 0}>
            {() => (
              <FormButton
                variant="subtle"
                size="compact-xs"
                onClick={() => onFilterRowsChange([])}
              >
                {t('dashboard.builder.clearFilters')}
              </FormButton>
            )}
          </UtilsIf>
        </div>

        <UtilsFor
          each={filterRows}
          eachKey={({ item }) => item.row.id}
        >
          {({ item: { row, field } }) => (
            <div className="flex flex-col gap-1.5 p-2 rounded-sm bg-gray-50 dark:bg-neutral-800/60">
              <div className="flex items-center gap-1">
                <FormSelect
                  aria-label={t('dashboard.builder.filterField')}
                  placeholder={t('dashboard.builder.filterField')}
                  data={filterFieldOptions(row.id)}
                  value={field?.fieldPath ?? null}
                  onChange={value => changeFilterField(row.id, value)}
                  clearable={false}
                  size="sm"
                  className="flex-1 min-w-0"
                />

                <FormButton
                  variant="subtle"
                  color="gray"
                  size="compact-xs"
                  icon="lucide:x"
                  tooltip={t('dashboard.builder.removeFilter')}
                  onClick={() => onFilterRowsChange(rows.filter(item => item.id !== row.id))}
                />
              </div>

              <UtilsIf condition={!!field?.date}>
                {() => (
                  <FormSegmentedControl
                    aria-label={t('dashboard.builder.granularity.label')}
                    size="xs"
                    fullWidth
                    data={granularityOptions}
                    value={field!.granularity ?? ''}
                    onChange={value => updateFilterRow(row.id, { path: getSummaryPath(field!, value as `${ESummaryDateGranularity}`), values: [] })}
                  />
                )}
              </UtilsIf>

              <UtilsIf condition={!!field}>
                {() => (
                  <FormMultiSelect
                    aria-label={t('dashboard.builder.filterPlaceholder')}
                    placeholder={row.values.length > 0 ? undefined : t('dashboard.builder.filterPlaceholder')}
                    data={filterOptions[row.path] ?? []}
                    value={row.values}
                    onChange={values => updateFilterRow(row.id, { values })}
                    size="sm"
                    searchable
                  />
                )}
              </UtilsIf>
            </div>
          )}
        </UtilsFor>

        <div>
          <FormButton
            variant="default"
            size="xs"
            leftIcon="lucide:plus"
            onClick={() => onFilterRowsChange([...rows, createSummaryFilterRow()])}
          >
            {t('dashboard.builder.addFilter')}
          </FormButton>
        </div>
      </div>
    </UtilsCard>
  );
}
