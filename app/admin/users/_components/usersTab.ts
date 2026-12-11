export const USERS_TABS = ['users', 'pending'] as const;

export type UsersTab = typeof USERS_TABS[number];

export function parseUsersTab(value: string | null | undefined): UsersTab {
  return USERS_TABS.includes(value as UsersTab) ? value as UsersTab : 'users';
}
