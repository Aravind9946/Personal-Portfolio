import { defineConfig } from 'drizzle-kit';

// `generate` only reads the schema files; `migrate` and `studio` need DATABASE_URL.
// The value is read from the environment (or apps/api/.env) and never printed.
try {
  process.loadEnvFile();
} catch {
  // no .env file: fine
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  strict: true,
  verbose: false,
});
