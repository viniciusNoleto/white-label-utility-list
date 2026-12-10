import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '@/src/resources/auth/stores/useAuthStore';

const user = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'admin', status: 'approved' };

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, sessionExpired: false });
  });

  it('starts logged out', () => {
    expect(useAuthStore.getState().isLogged()).toBe(false);
  });

  it('isLogged follows the user (tokens live in httpOnly cookies, not in the store)', () => {
    useAuthStore.getState().setUser(user);
    expect(useAuthStore.getState().isLogged()).toBe(true);
  });

  it('does not expose or persist tokens in JS-readable state', () => {
    useAuthStore.getState().setUser(user);

    expect(Object.keys(useAuthStore.getState())).not.toEqual(expect.arrayContaining(['accessToken']));
    expect(document.cookie).not.toContain('access_token');
  });

  it('logout clears the user and the expired flag', () => {
    useAuthStore.getState().setUser(user);
    useAuthStore.getState().setSessionExpired(true);

    useAuthStore.getState().logout();

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });

  it('setSessionExpired toggles the sessionExpired flag', () => {
    useAuthStore.getState().setSessionExpired(true);
    expect(useAuthStore.getState().sessionExpired).toBe(true);
  });
});
