// @vitest-environment node
// Node, not jsdom: like a Cloudflare Function, it may read and set Cookie headers.
import { describe, expect, it, vi } from 'vitest';
import { apiOriginFrom, proxyToApi } from './api-proxy';

const api = 'https://api.example.com';

function capture() {
  const fetchImpl = vi.fn<typeof fetch>(
    async () =>
      new Response('{}', { status: 200, headers: { 'set-cookie': 'session=abc; HttpOnly' } }),
  );
  const sent = () => {
    const [target, init] = fetchImpl.mock.calls[0]!;
    return { url: String(target), init: init!, headers: new Headers(init!.headers) };
  };
  return { fetchImpl, sent };
}

describe('Studio → API proxy', () => {
  it('sends the same path, query, method, cookie and body to the API', async () => {
    const { fetchImpl, sent } = capture();
    const request = new Request('https://admin.example.com/api/admin/skills?view=developer', {
      method: 'POST',
      headers: {
        cookie: 'session=abc',
        'content-type': 'application/json',
        origin: 'https://admin.example.com',
        'cf-connecting-ip': '203.0.113.7',
      },
      body: JSON.stringify({ skillName: 'TypeScript' }),
    });
    const response = await proxyToApi(request, api, fetchImpl);

    const { url, init, headers } = sent();
    expect(url).toBe('https://api.example.com/api/admin/skills?view=developer');
    expect(init.method).toBe('POST');
    expect(init.redirect).toBe('manual');
    expect(new TextDecoder().decode(init.body as ArrayBuffer)).toBe('{"skillName":"TypeScript"}');
    expect(headers.get('cookie')).toBe('session=abc');
    expect(headers.get('origin')).toBe('https://admin.example.com');
    expect(headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(headers.has('host')).toBe(false);
    // The login cookie comes back to the browser on the Studio's domain.
    expect(response.headers.get('set-cookie')).toContain('session=abc');
  });

  it('sends no body with GET', async () => {
    const { fetchImpl, sent } = capture();
    await proxyToApi(new Request('https://admin.example.com/api/auth/get-session'), api, fetchImpl);
    expect(sent().init.body).toBeUndefined();
  });

  it('answers 503 when API_ORIGIN is missing or not https', async () => {
    const { fetchImpl } = capture();
    for (const setting of [undefined, '', 'http://api.example.com', 'nonsense']) {
      const response = await proxyToApi(
        new Request('https://admin.example.com/api/x'),
        setting,
        fetchImpl,
      );
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({
        error: {
          code: 'API_NOT_CONFIGURED',
          message: 'The Studio is not connected to the API yet.',
        },
      });
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('answers 502 when the API cannot be reached', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new TypeError('network down');
    });
    const response = await proxyToApi(
      new Request('https://admin.example.com/api/x'),
      api,
      fetchImpl,
    );
    expect(response.status).toBe(502);
  });

  it('keeps only the origin of API_ORIGIN; plain http only for localhost', () => {
    expect(apiOriginFrom('https://api.example.com/some/path')).toBe(api);
    expect(apiOriginFrom('http://localhost:4000')).toBe('http://localhost:4000');
    expect(apiOriginFrom('http://api.example.com')).toBeUndefined();
  });
});
