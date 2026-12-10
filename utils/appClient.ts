import { ApiMessage } from '@/src/shared/types/api';
import { useAuthStore } from '@/src/resources/auth/stores/useAuthStore';
import type { IAuthSession } from '@/src/resources/auth/models/AuthUser';

export type AppApiResponse<T> = {
  success: boolean;
  message: ApiMessage;
  data: T;
};

/**
 * Mensagem usada quando a resposta não é JSON (ex.: página HTML 502 do nginx
 * enquanto o app reinicia). Antes, `res.json()` explodia com um SyntaxError e a
 * UI mostrava a mensagem genérica sem explicação.
 */
const UNAVAILABLE_MESSAGE: ApiMessage = {
  'pt-br': 'O servidor está indisponível no momento. Tente novamente em instantes.',
  'es-mx': 'El servidor no está disponible en este momento. Inténtalo de nuevo en unos instantes.',
  'en-us': 'The server is unavailable right now. Please try again in a moment.',
};

async function parseResponse<T>(res: Response): Promise<AppApiResponse<T>> {
  try {
    return await res.json();
  } catch {
    return { success: false, message: UNAVAILABLE_MESSAGE, data: null as T };
  }
}

const AUTH_NO_REFRESH_PREFIXES = ['/api/auth/login', '/api/auth/register', '/api/auth/logout', '/api/auth/token/refresh'];

function isAuthNoRefreshUrl(url: string) {
  return AUTH_NO_REFRESH_PREFIXES.some((prefix) => url.startsWith(prefix));
}

/**
 * Um único refresh em voo por aba: as requisições que tomam 401 enquanto ele
 * acontece aguardam a mesma Promise, em vez de cada uma rotacionar o token.
 *
 * Os tokens não passam pelo JS — o servidor lê o refresh do cookie httpOnly e
 * grava o par novo via Set-Cookie.
 *
 * Resultado:
 * - 'refreshed': par novo gravado; repita a requisição.
 * - 'concurrent' (409): outra aba/navegação rotacionou primeiro; o cookie novo já
 *   chegou (ou está chegando) ao browser — repita a requisição também.
 */
let refreshInFlight: Promise<'refreshed' | 'concurrent'> | null = null;

async function refreshSession(): Promise<'refreshed' | 'concurrent'> {
  const res = await fetch('/api/auth/token/refresh', { method: 'POST' });
  const data = await parseResponse<IAuthSession>(res);

  if (res.status === 409) return 'concurrent';
  if (!data.success) throw data;

  useAuthStore.getState().setUser(data.data.user);

  return 'refreshed';
}

function handleSessionExpired() {
  useAuthStore.getState().logout();
  useAuthStore.getState().setSessionExpired(true);
}

/**
 * Executa a requisição e, se ela tomar 401, renova a sessão e repete UMA vez.
 * Usado tanto pelas chamadas JSON quanto pelo download de arquivos (`blob`) —
 * antes o download não renovava a sessão e falhava depois de 2 min parado.
 */
async function fetchWithSessionRefresh(url: string, options: RequestInit): Promise<Response> {
  const res = await fetch(url, options);

  if (res.status !== 401 || isAuthNoRefreshUrl(url)) return res;

  try {
    refreshInFlight ??= refreshSession().finally(() => {
      refreshInFlight = null;
    });

    await refreshInFlight;
  } catch (err) {
    handleSessionExpired();
    throw err;
  }

  return fetch(url, options);
}

async function request<T>(url: string, options: RequestInit = {}): Promise<AppApiResponse<T>> {
  const res = await fetchWithSessionRefresh(url, options);
  const data = await parseResponse<T>(res);

  if (data.success) return data;

  throw data;
}

export const appClient = {
  async blob(url: string, options?: { signal?: AbortSignal }): Promise<{ blob: Blob; filename: string }> {
    const res = await fetchWithSessionRefresh(url, { signal: options?.signal });

    if (!res.ok) throw await parseResponse<null>(res);

    const disposition = res.headers.get('Content-Disposition') ?? '';
    const filename = disposition.match(/filename="?([^"]+)"?/)?.[1] ?? 'download';

    return { blob: await res.blob(), filename };
  },
  get<T>(url: string, options?: { signal?: AbortSignal }): Promise<AppApiResponse<T>> {
    return request<T>(url, { signal: options?.signal });
  },
  post<T>(url: string, options: { body: any; signal?: AbortSignal }): Promise<AppApiResponse<T>> {
    return request<T>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options.body),
      signal: options.signal,
    });
  },
  put<T>(url: string, options: { body: any }): Promise<AppApiResponse<T>> {
    return request<T>(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options.body),
    });
  },
  patch<T>(url: string, options: { body: any }): Promise<AppApiResponse<T>> {
    return request<T>(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options.body),
    });
  },
  delete<T>(url: string): Promise<AppApiResponse<T>> {
    return request<T>(url, { method: 'DELETE' });
  },
};
