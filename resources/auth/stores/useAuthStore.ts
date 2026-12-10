import { create } from 'zustand';
import type { IAuthUser } from '../models/AuthUser';

/**
 * Estado de autenticação do client.
 *
 * Não guarda tokens: eles vivem só em cookies httpOnly, gravados pelo servidor
 * (ver libs/auth/cookies.ts). O client sabe apenas QUEM está logado e se a
 * sessão expirou — o browser envia os cookies sozinho em toda requisição same-origin.
 */
type AuthState = {
  user: IAuthUser | null;
  sessionExpired: boolean;
  setUser: (user: IAuthUser | null) => void;
  setSessionExpired: (value: boolean) => void;
  logout: () => void;
  isLogged: () => boolean;
};

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  sessionExpired: false,
  setUser: (user) => set({ user }),
  setSessionExpired: (value) => set({ sessionExpired: value }),
  logout: () => set({ user: null, sessionExpired: false }),
  isLogged: () => !!get().user,
}));
