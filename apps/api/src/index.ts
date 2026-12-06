import { createApp } from './app';
import { loadEnv } from './env';

// Load apps/api/.env when present (local development). Hosting platforms set real env vars instead.
try {
  process.loadEnvFile();
} catch {
  // no .env file: fine
}

const env = loadEnv();
const app = createApp();

app.listen(env.PORT, () => {
  console.warn(`API listening on http://localhost:${env.PORT}`);
});
