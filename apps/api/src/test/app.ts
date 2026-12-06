import { randomBytes } from 'node:crypto';
import { createApp } from '../app';
import { createAuth } from '../auth';
import { createTestDatabase } from './database';

/** The admin app's origin in tests (sent as `Origin` on sign-in requests). */
export const testAdminOrigin = 'http://localhost:5173';

/** Random throwaway password for a test admin: never a real credential. */
export const randomTestPassword = () => randomBytes(18).toString('base64url');

/**
 * A full app wired to the test database, with a random auth secret.
 * Each call gets fresh rate-limit counters.
 */
export function createTestApp() {
  const { db, close } = createTestDatabase();
  const auth = createAuth({
    db,
    secret: randomBytes(32).toString('hex'),
    baseURL: 'http://localhost:4000',
    trustedOrigins: [testAdminOrigin],
  });
  return { app: createApp({ auth }), auth, db, close };
}
