import { createApp } from './app';
import { createAuth } from './auth';
import { createDatabase } from './db/client';
import { loadEnv } from './env';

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
const app = createApp({ auth });

app.listen(env.PORT, () => {
  console.warn(`API listening on http://localhost:${env.PORT}`);
});
