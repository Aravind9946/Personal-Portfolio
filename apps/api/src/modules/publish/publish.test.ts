import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as t from '../../db/schema';
import { createTestApp, signInAsAdmin } from '../../test/app';
import { truncateAllTables } from '../../test/database';
import { createDeployHook, type DeployHook, readHostingBuildId } from './deploy-hook';

/** A mocked deploy hook the test resolves or rejects by hand. */
function controllableHook() {
  let settle: { resolve: (id: string | null) => void; reject: (error: Error) => void } | undefined;
  const hook = vi.fn<DeployHook>(
    () =>
      new Promise((resolve, reject) => {
        settle = { resolve: (id) => resolve({ hostingBuildId: id }), reject };
      }),
  );
  return {
    hook,
    succeed: (id: string | null) => settle?.resolve(id),
    fail: () => settle?.reject(new Error('down')),
  };
}

const mock = controllableHook();
const ctx = createTestApp({ deployHook: mock.hook });
let cookie: string;

beforeAll(async () => {
  await truncateAllTables(ctx.db);
  cookie = await signInAsAdmin(ctx);
});
beforeEach(async () => {
  await ctx.db.delete(t.publishHistory);
  mock.hook.mockClear();
});
afterAll(() => ctx.close());

const publish = () => request(ctx.app).post('/api/admin/publish').set('Cookie', cookie);
const latest = async () =>
  (await request(ctx.app).get('/api/admin/publish/latest').set('Cookie', cookie)).body.latest;
const overview = async () =>
  (await request(ctx.app).get('/api/admin/overview').set('Cookie', cookie)).body;

describe('Publish changes', () => {
  it('starts a run, calls the hook once and records success with the build id', async () => {
    expect(await latest()).toBeNull();

    const res = await publish();
    expect(res.status).toBe(202);
    expect(res.body.publishId).toMatch(/^[0-9a-f-]{36}$/);
    expect(mock.hook).toHaveBeenCalledTimes(1);
    expect(await latest()).toMatchObject({
      id: res.body.publishId,
      publishStatus: 'started',
      finishedAt: null,
    });
    expect((await overview()).lastPublishedAt).toBeNull();

    mock.succeed('build-123');
    await vi.waitFor(async () => expect((await latest()).publishStatus).toBe('succeeded'));
    const run = await latest();
    expect(run.hostingBuildId).toBe('build-123');
    expect(run.finishedAt).not.toBeNull();
    expect((await overview()).lastPublishedAt).toBe(run.finishedAt);
  });

  it('refuses a second publish while one is running', async () => {
    expect((await publish()).status).toBe(202);
    const again = await publish();
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('PUBLISH_IN_PROGRESS');
    expect(mock.hook).toHaveBeenCalledTimes(1);
    mock.succeed(null);
    await vi.waitFor(async () => expect((await latest()).publishStatus).toBe('succeeded'));
    expect((await publish()).status).toBe(202);
    mock.succeed(null);
  });

  it('records a failure when the host refuses, without changing "Last published"', async () => {
    await publish();
    mock.fail();
    await vi.waitFor(async () => expect((await latest()).publishStatus).toBe('failed'));
    expect((await overview()).lastPublishedAt).toBeNull();
  });

  it('remembers which admin published', async () => {
    await publish();
    mock.succeed(null);
    const [row] = await ctx.db.select().from(t.publishHistory);
    const [admin] = await ctx.db.select().from(t.adminUsers);
    expect(row?.publishedById).toBe(admin?.id);
  });
});

describe('without DEPLOY_HOOK_URL', () => {
  const bare = createTestApp();
  afterAll(() => bare.close());

  it('answers 503 and records nothing', async () => {
    const bareCookie = await signInAsAdmin(bare);
    const res = await request(bare.app).post('/api/admin/publish').set('Cookie', bareCookie);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('PUBLISH_NOT_SET_UP');
    expect(await bare.db.$count(t.publishHistory)).toBe(0);
  });
});

describe('createDeployHook', () => {
  // Fake host URL for the test; nothing is sent over the network.
  const hookUrl = 'https://api.example.test/deploy-hooks/abc';

  it('POSTs to the hook and reads the build id', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      Response.json({ success: true, result: { id: 'cf-build-1' } }),
    );
    expect(await createDeployHook(hookUrl, fetchFn)()).toEqual({ hostingBuildId: 'cf-build-1' });
    expect(fetchFn).toHaveBeenCalledWith(hookUrl, expect.objectContaining({ method: 'POST' }));
  });

  it('fails on an error status without putting the URL in the message', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response('nope', { status: 401 }));
    const error = await createDeployHook(hookUrl, fetchFn)().catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('401');
    expect((error as Error).message).not.toContain('deploy-hooks');
  });

  it('reads build ids from Cloudflare and Vercel replies', () => {
    expect(readHostingBuildId({ result: { id: 'a' } })).toBe('a');
    expect(readHostingBuildId({ job: { id: 'b' } })).toBe('b');
    expect(readHostingBuildId('not json')).toBeNull();
    expect(readHostingBuildId({ result: { id: 42 } })).toBeNull();
  });
});
