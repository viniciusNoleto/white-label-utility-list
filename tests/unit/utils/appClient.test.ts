import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appClient } from '@/src/utils/appClient';
import { useAuthStore } from '@/src/resources/auth/stores/useAuthStore';

const okMessage = { 'pt-br': 'ok', 'es-mx': 'ok', 'en-us': 'ok' };
const user = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'admin', status: 'approved' };

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

const fetchMock = vi.fn();

describe('appClient', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    useAuthStore.setState({ user: null, sessionExpired: false });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the parsed body on success and never sends tokens from JS (they live in httpOnly cookies)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true, message: okMessage, data: [1] }));

    const res = await appClient.get<number[]>('/api/x');

    expect(res.data).toEqual([1]);

    const [, opts] = fetchMock.mock.calls[0];
    expect(JSON.stringify(opts.headers ?? {})).not.toContain('Authorization');
  });

  it('turns a non-JSON error page (e.g. nginx 502) into an API-shaped error instead of a SyntaxError', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>502 Bad Gateway</html>', { status: 502 }));

    await expect(appClient.get('/api/x')).rejects.toMatchObject({ success: false, message: { 'en-us': expect.stringContaining('unavailable') } });
  });

  it('serializes the body for post, put and patch and uses DELETE for delete', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, message: okMessage, data: null }));

    await appClient.post('/api/a', { body: { a: 1 } });
    await appClient.put('/api/b', { body: { b: 2 } });
    await appClient.patch('/api/c', { body: { c: 3 } });
    await appClient.delete('/api/d');

    expect(fetchMock.mock.calls.map(([url, opts]) => [url, opts.method, opts.body])).toEqual([
      ['/api/a', 'POST', '{"a":1}'],
      ['/api/b', 'PUT', '{"b":2}'],
      ['/api/c', 'PATCH', '{"c":3}'],
      ['/api/d', 'DELETE', undefined],
    ]);
  });

  it('throws the body on non-401 errors without refreshing', async () => {
    const error = { success: false, message: okMessage, data: null };
    fetchMock.mockResolvedValueOnce(jsonResponse(error, 422));

    await expect(appClient.get('/api/x')).rejects.toEqual(error);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not try to refresh on auth endpoints', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: false, message: okMessage, data: null }, 401));

    await expect(appClient.post('/api/auth/login', { body: {} })).rejects.toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refreshes the session once on 401, retries and shares the refresh between concurrent requests', async () => {
    let refreshed = false;

    fetchMock.mockImplementation(async (url: string, opts: RequestInit = {}) => {
      if (url === '/api/auth/token/refresh') {
        expect(opts.body).toBeUndefined();
        refreshed = true;
        return jsonResponse({ success: true, message: okMessage, data: { user } });
      }

      // Simula o browser: depois do refresh, os cookies novos vão junto e a API aceita.
      if (refreshed) return jsonResponse({ success: true, message: okMessage, data: url });

      return jsonResponse({ success: false, message: okMessage, data: null }, 401);
    });

    const [a, b] = await Promise.all([appClient.get('/api/a'), appClient.get('/api/b')]);

    expect(a.data).toBe('/api/a');
    expect(b.data).toBe('/api/b');
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/auth/token/refresh')).toHaveLength(1);
    expect(useAuthStore.getState().user).toEqual(user);
  });

  it('retries the original request when the refresh lost a race to another tab (409) without expiring the session', async () => {
    let calls = 0;

    fetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/auth/token/refresh') return jsonResponse({ success: false, message: okMessage, data: null }, 409);

      calls += 1;
      if (calls === 1) return jsonResponse({ success: false, message: okMessage, data: null }, 401);

      return jsonResponse({ success: true, message: okMessage, data: 'ok' });
    });

    const res = await appClient.get('/api/x');

    expect(res.data).toBe('ok');
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });

  it('marks the session as expired when the refresh fails', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/auth/token/refresh') return jsonResponse({ success: false, message: okMessage, data: null }, 401);

      return jsonResponse({ success: false, message: okMessage, data: null }, 401);
    });

    await expect(appClient.get('/api/x')).rejects.toBeTruthy();

    expect(useAuthStore.getState().sessionExpired).toBe(true);
    expect(useAuthStore.getState().user).toBeNull();
  });

  describe('blob', () => {
    it('returns the blob and the filename from Content-Disposition', async () => {
      fetchMock.mockResolvedValueOnce(new Response('data', { status: 200, headers: { 'Content-Disposition': 'attachment; filename="lista.xlsx"' } }));

      const res = await appClient.blob('/api/export');

      expect(res.filename).toBe('lista.xlsx');
      expect(await res.blob.text()).toBe('data');
    });

    it('defaults the filename and throws the JSON body on error', async () => {
      fetchMock.mockResolvedValueOnce(new Response('data', { status: 200 }));
      expect((await appClient.blob('/api/export')).filename).toBe('download');

      const error = { success: false, message: okMessage, data: null };
      fetchMock.mockResolvedValueOnce(jsonResponse(error, 500));
      await expect(appClient.blob('/api/export')).rejects.toEqual(error);
    });

    it('renews the session on 401 before downloading (export after the access token expired)', async () => {
      let refreshed = false;

      fetchMock.mockImplementation(async (url: string) => {
        if (url === '/api/auth/token/refresh') {
          refreshed = true;
          return jsonResponse({ success: true, message: okMessage, data: { user } });
        }

        if (!refreshed) return jsonResponse({ success: false, message: okMessage, data: null }, 401);

        return new Response('data', { status: 200, headers: { 'Content-Disposition': 'attachment; filename="lista.xlsx"' } });
      });

      const res = await appClient.blob('/api/export');

      expect(res.filename).toBe('lista.xlsx');
    });
  });
});
