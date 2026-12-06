import { createApp } from './app';
import { createAuth } from './auth';
import { createDatabase } from './db/client';
import { loadEnv } from './env';
import { createLogger } from './logger';

// Load apps/api/.env when present (local development). Hosting platforms set real env vars instead.
try {
  process.loadEnvFile();
} catch {
  // no .env file: fine
}

const env = loadEnv();
const { db } = createDatabase(env.DATABASE_URL);
const auth = createAuth({
  db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: env.CORS_ORIGINS,
});
const logger = createLogger({ level: env.LOG_LEVEL, pretty: env.NODE_ENV === 'development' });
const app = createApp({
  db,
  auth,
  logger,
  corsOrigins: env.CORS_ORIGINS,
  trustProxyHops: env.TRUST_PROXY,
  mediaPublicBaseUrl: env.MEDIA_PUBLIC_BASE_URL ?? `${env.BETTER_AUTH_URL}/media`,
  ipHashKey: env.IP_HASH_SALT ?? `ip-hash:${env.BETTER_AUTH_SECRET}`,
});

app.listen(env.PORT, () => {
  logger.info(`API listening on http://localhost:${env.PORT}`);
});
