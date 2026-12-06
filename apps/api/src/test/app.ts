import { randomBytes } from 'node:crypto';
import { createApp } from '../app';
import { createAuth } from '../auth';
import { createLogger, type Logger } from '../logger';
import { createTestDatabase } from './database';

/** The admin app's origin in tests (sent as `Origin` on sign-in requests). */
export const testAdminOrigin = 'http://localhost:5173';
/** The public site's origin in tests. */
export const testSiteOrigin = 'http://localhost:4321';

/** Where test file URLs point. */
export const testMediaBaseUrl = 'http://localhost:4000/media';

/** Random throwaway password for a test admin: never a real credential. */
export const randomTestPassword = () => randomBytes(18).toString('base64url');

/**
 * A full app wired to the test database, with a random auth secret.
 * Each call gets fresh rate-limit counters.
 */
export function createTestApp(options: { logger?: Logger } = {}) {
  const { db, close } = createTestDatabase();
  const auth = createAuth({
    db,
    secret: randomBytes(32).toString('hex'),
    baseURL: 'http://localhost:4000',
    trustedOrigins: [testAdminOrigin],
  });
  const app = createApp({
    db,
    auth,
    logger: options.logger ?? createLogger({ level: 'silent' }),
    corsOrigins: [testAdminOrigin, testSiteOrigin],
    trustProxyHops: 0,
    mediaPublicBaseUrl: testMediaBaseUrl,
    ipHashKey: randomBytes(16).toString('hex'),
  });
  return { app, auth, db, close };
}

/**
 * Creates the test admin (if needed) and signs in. Returns the `Cookie` header value.
 * Uses a random password each time: never a real credential.
 */
export async function signInAsAdmin(ctx: ReturnType<typeof createTestApp>): Promise<string> {
  const { createOrUpdateAdmin } = await import('../admin-account');
  const supertest = (await import('supertest')).default;
  const email = 'admin@example.com';
  const password = randomTestPassword();
  await createOrUpdateAdmin(ctx.auth, { email, password, name: 'Aravind' });
  const res = await supertest(ctx.app)
    .post('/api/auth/sign-in/email')
    .set('Origin', testAdminOrigin)
    .send({ email, password });
  if (res.status !== 200) throw new Error(`Test sign-in failed with ${res.status}`);
  return ([] as string[])
    .concat(res.headers['set-cookie'] ?? [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}
