import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appClient } from '@/src/utils/appClient';

const okMessage = { 'pt-br': 'ok', 'es-mx': 'ok', 'en-us': 'ok' };

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

const fetchMock = vi.fn();
const assign = vi.fn();

describe('appClient', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    assign.mockReset();
    vi.stubGlobal('location', { ...window.location, assign });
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

  it('does not try to refresh on the session routes (a 401 there is final: wrong password, no session)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ success: false, message: okMessage, data: null }, 401));

    await expect(appClient.post('/api/auth/login', { body: {} })).rejects.toBeTruthy();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(assign).not.toHaveBeenCalled();
  });

  it('refreshes once on 401 (no body: the refresh token travels in the httpOnly cookie), retries, and shares the refresh between concurrent requests', async () => {
    let refreshed = false;

    fetchMock.mockImplementation(async (url: string, opts: RequestInit = {}) => {
      if (url === '/api/auth/token/refresh') {
        expect(opts.body).toBeUndefined();
        expect(JSON.stringify(opts.headers ?? {})).not.toMatch(/token|cookie|authorization/i);
        await new Promise(resolve => setTimeout(resolve, 10));
        refreshed = true;
        return jsonResponse({ success: true, message: okMessage, data: null });
      }

      if (refreshed) return jsonResponse({ success: true, message: okMessage, data: url });

      return jsonResponse({ success: false, message: okMessage, data: null }, 401);
    });

    const [a, b, c] = await Promise.all([appClient.get('/api/a'), appClient.get('/api/b'), appClient.delete('/api/c')]);

    expect([a.data, b.data, c.data]).toEqual(['/api/a', '/api/b', '/api/c']);
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/auth/token/refresh')).toHaveLength(1);
    expect(assign).not.toHaveBeenCalled();
  });

  it('retries the original request when the refresh lost a race to another replica (409), without logging out', async () => {
    let calls = 0;

    fetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/auth/token/refresh') return jsonResponse({ success: false, message: okMessage, data: null }, 409);

      calls += 1;
      if (calls === 1) return jsonResponse({ success: false, message: okMessage, data: null }, 401);

      return jsonResponse({ success: true, message: okMessage, data: 'ok' });
    });

    expect((await appClient.get('/api/x')).data).toBe('ok');
    expect(assign).not.toHaveBeenCalled();
  });

  it('goes to the login page when the session cannot be renewed', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: false, message: okMessage, data: null }, 401));

    await expect(appClient.get('/api/x')).rejects.toBeTruthy();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/x', '/api/auth/token/refresh']);
    expect(assign).toHaveBeenCalledWith('/auth/login');
  });

  describe('blob', () => {
    it('renews the session on 401 before downloading (export after the access token expired)', async () => {
      let refreshed = false;

      fetchMock.mockImplementation(async (url: string) => {
        if (url === '/api/auth/token/refresh') {
          refreshed = true;
          return jsonResponse({ success: true, message: okMessage, data: null });
        }

        if (!refreshed) return jsonResponse({ success: false, message: okMessage, data: null }, 401);

        return new Response('data', { status: 200, headers: { 'Content-Disposition': 'attachment; filename="lista.xlsx"' } });
      });

      expect((await appClient.blob('/api/export')).filename).toBe('lista.xlsx');
    });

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
  });
});
