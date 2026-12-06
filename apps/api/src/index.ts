import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { createAuth } from './auth';
import { createDatabase } from './db/client';
import { loadEnv } from './env';
import { createLogger } from './logger';
import { createDeployHook } from './modules/publish/deploy-hook';
import { createLocalStorage } from './storage/local';
import { createR2Storage } from './storage/r2';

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
const storage =
  env.STORAGE_DRIVER === 'r2'
    ? createR2Storage({
        // loadEnv guarantees these are set when STORAGE_DRIVER=r2.
        accountId: env.R2_ACCOUNT_ID!,
        accessKeyId: env.R2_ACCESS_KEY_ID!,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
        bucket: env.R2_BUCKET!,
      })
    : createLocalStorage({
        // apps/api/uploads (git-ignored), from both src/ and dist/.
        folder: fileURLToPath(new URL('../uploads', import.meta.url)),
        apiBaseUrl: env.BETTER_AUTH_URL,
      });
const logger = createLogger({ level: env.LOG_LEVEL, pretty: env.NODE_ENV === 'development' });
const app = createApp({
  db,
  auth,
  logger,
  corsOrigins: env.CORS_ORIGINS,
  trustProxyHops: env.TRUST_PROXY,
  storage,
  deployHook: env.DEPLOY_HOOK_URL ? createDeployHook(env.DEPLOY_HOOK_URL) : undefined,
  mediaPublicBaseUrl: env.MEDIA_PUBLIC_BASE_URL ?? new URL(env.BETTER_AUTH_URL).origin,
  ipHashKey: env.IP_HASH_SALT ?? `ip-hash:${env.BETTER_AUTH_SECRET}`,
});

app.listen(env.PORT, () => {
  logger.info(`API listening on http://localhost:${env.PORT}`);
});
