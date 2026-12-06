import { createOrUpdateAdmin } from '../admin-account';
import { createAuth } from '../auth';
import { createDatabase } from '../db/client';
import { loadEnv } from '../env';

// `pnpm --filter api create-admin`: creates the single admin from ADMIN_EMAIL / ADMIN_PASSWORD
// (and optional ADMIN_NAME). Run again with the same email to reset the password.
// Values are read from the environment (or apps/api/.env) and never printed.
try {
  process.loadEnvFile();
} catch {
  // no .env file: fine
}

const env = loadEnv();
const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (in apps/api/.env or the environment).');
  process.exit(1);
}

const { db, close } = createDatabase(env.DATABASE_URL, { maxConnections: 1 });
const auth = createAuth({
  db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: env.CORS_ORIGINS,
});

try {
  const result = await createOrUpdateAdmin(auth, {
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    name: ADMIN_NAME || 'Admin',
  });
  console.warn(
    result === 'created'
      ? 'Admin created. You can now sign in to the admin.'
      : 'Admin password updated. All browsers were signed out.',
  );
  console.warn('You can now remove ADMIN_PASSWORD from apps/api/.env.');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Could not create the admin.');
  process.exitCode = 1;
} finally {
  await close();
}
