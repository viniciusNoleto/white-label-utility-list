export const SETTINGS_TABS = ['fields', 'columns', 'lists', 'objects'] as const;

export type SettingsTab = typeof SETTINGS_TABS[number];

export function parseSettingsTab(value: string | null | undefined): SettingsTab {
  return SETTINGS_TABS.includes(value as SettingsTab) ? value as SettingsTab : 'fields';
}
