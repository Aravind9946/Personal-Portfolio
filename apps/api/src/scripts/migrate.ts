import { readDatabaseUrl } from '../db/client';
import { runMigrations } from '../db/migrate';

// `pnpm db:migrate`: applies pending migrations to DATABASE_URL.
try {
  process.loadEnvFile();
} catch {
  // no .env file: fine
}

await runMigrations(readDatabaseUrl());
console.warn('Migrations applied.');
