import type { Router } from 'express';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../../test/app';
import { adminRouter } from './router';

const ctx = createTestApp();
afterAll(() => ctx.close());

interface Layer {
  rawPath?: unknown;
  route?: { path: string; methods: Record<string, boolean> };
  handle?: { stack?: Layer[] };
}

/** Walks the admin router and lists every route as [METHOD, /api/admin/…]. */
function discoverRoutes(stack: Layer[], prefix = '/api/admin'): [string, string][] {
  return stack.flatMap((layer) => {
    if (layer.route) {
      return Object.keys(layer.route.methods)
        .filter((method) => method !== '_all')
        .map((method): [string, string] => [method.toUpperCase(), prefix + layer.route!.path]);
    }
    if (layer.handle?.stack) {
      const mount = typeof layer.rawPath === 'string' && layer.rawPath !== '/' ? layer.rawPath : '';
      return discoverRoutes(layer.handle.stack, prefix + mount);
    }
    return [];
  });
}

const routes = discoverRoutes(
  (
    adminRouter(ctx.db, ctx.auth, { storage: ctx.storage, mediaPublicBaseUrl: '' }) as Router & {
      stack: Layer[];
    }
  ).stack,
).map(([method, path]): [string, string] => [
  method,
  path
    .replace(':id', '6f1f3c39-5c52-4b0b-9a43-1f0a8f3c2a11')
    .replace(':view', 'developer')
    .replace(':sectionName', 'about'),
]);

describe('admin routes', () => {
  it('are all discovered (guards the test below against silently checking nothing)', () => {
    expect(routes.length).toBeGreaterThanOrEqual(50);
    expect(routes).toContainEqual(['GET', '/api/admin/overview']);
    expect(routes).toContainEqual([
      'PATCH',
      '/api/admin/skills/6f1f3c39-5c52-4b0b-9a43-1f0a8f3c2a11',
    ]);
  });

  it.each(routes)('%s %s returns 401 without a session', async (method, path) => {
    const res = await request(ctx.app)
      [method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete'](path)
      .send(method === 'GET' ? undefined : {});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
