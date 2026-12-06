import { healthResponseSchema } from '@portfolio/shared';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createTestApp } from './test/app';

const { app, close } = createTestApp();
afterAll(close);

describe('GET /api/health', () => {
  it('returns 200 with a body matching the shared schema', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(healthResponseSchema.parse(res.body)).toEqual({ ok: true });
  });

  it('does not advertise Express', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
  });
});
