import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createLogger } from '../logger';
import { createTestApp, testAdminOrigin, testSiteOrigin } from '../test/app';

const { app, close } = createTestApp();
afterAll(close);

describe('security headers', () => {
  it('sets helmet headers, noindex and a request id', async () => {
    const res = await request(app).get('/api/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toMatch(/max-age=/);
    expect(res.headers['content-security-policy']).toMatch(/default-src 'self'/);
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('CORS allowlist', () => {
  it('answers a preflight from the admin origin, with credentials', async () => {
    const res = await request(app)
      .options('/api/admin/me')
      .set('Origin', testAdminOrigin)
      .set('Access-Control-Request-Method', 'PATCH');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(testAdminOrigin);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('allows the public site origin', async () => {
    const res = await request(app).get('/api/health').set('Origin', testSiteOrigin);
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(testSiteOrigin);
  });

  it('refuses any other origin with 403 and no CORS headers', async () => {
    for (const method of ['get', 'options'] as const) {
      const res = await request(app)[method]('/api/health').set('Origin', 'https://evil.example');
      expect(res.status, method).toBe(403);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      if (method === 'get') {
        expect(res.body).toEqual({
          error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed.' },
        });
      }
    }
  });

  it('allows requests with no Origin header (server-side builds, curl)', async () => {
    expect((await request(app).get('/api/health')).status).toBe(200);
  });
});

describe('error shape', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Not found.' } });
  });

  it('rejects invalid JSON with 400', async () => {
    const res = await request(app)
      .post('/api/does-not-exist')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects bodies over 100 kB with 413', async () => {
    const res = await request(app)
      .post('/api/does-not-exist')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ text: 'x'.repeat(110 * 1024) }));
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects changes that are not sent as JSON with 415', async () => {
    const res = await request(app)
      .post('/api/admin/me')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send('name=x');
    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});

describe('global rate limit', () => {
  it('returns 429 after 300 requests in 15 minutes, but never for the health check', async () => {
    const limited = createTestApp();
    try {
      for (let i = 0; i < 300; i += 1) await request(limited.app).get('/api/nothing-here');
      const blocked = await request(limited.app).get('/api/nothing-here');
      expect(blocked.status).toBe(429);
      expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
      expect((await request(limited.app).get('/api/health')).status).toBe(200);
    } finally {
      await limited.close();
    }
  });
});

describe('request logs', () => {
  it('log method, url and status, but never cookies or bodies', async () => {
    const lines: string[] = [];
    const logger = createLogger({ level: 'info' }, { write: (line: string) => lines.push(line) });
    const logged = createTestApp({ logger });
    try {
      await request(logged.app)
        .post('/api/admin/me')
        .set('Cookie', 'better-auth.session_token=do-not-log-me')
        .set('Content-Type', 'application/json')
        .send({ password: 'do-not-log-me-either' });

      const output = lines.join('\n');
      expect(output).toContain('/api/admin/me');
      expect(output).toContain('"statusCode":401');
      expect(output).not.toContain('do-not-log-me');
    } finally {
      await logged.close();
    }
  });

  it('hide passwords and cookies even when logged on purpose', () => {
    const lines: string[] = [];
    const logger = createLogger({ level: 'info' }, { write: (line: string) => lines.push(line) });
    logger.info({ body: { password: 'p1' }, req: { headers: { cookie: 'c1' } } }, 'test');
    expect(lines.join('')).not.toMatch(/p1|c1/);
    expect(lines.join('')).toContain('[hidden]');
  });
});
