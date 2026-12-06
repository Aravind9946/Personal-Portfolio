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
