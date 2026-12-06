import { sql } from 'drizzle-orm';
import { createDatabase, readDatabaseUrl } from '../db/client';

/**
 * Test database helpers. Tests use TEST_DATABASE_URL (from the environment or apps/api/.env),
 * never DATABASE_URL, so running tests can't wipe dev content.
 */
export function readTestDatabaseUrl(): string {
  try {
    process.loadEnvFile();
  } catch {
    // no .env file: fine
  }
  return readDatabaseUrl(process.env, 'TEST_DATABASE_URL');
}

export function createTestDatabase() {
  return createDatabase(readTestDatabaseUrl(), { maxConnections: 2 });
}

/** Empties every table in the public schema except Drizzle's migration log. */
export async function truncateAllTables(db: ReturnType<typeof createTestDatabase>['db']) {
  const rows = await db.execute<{ table_name: string }>(sql`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  `);
  const names = rows.map((row) => `"${row.table_name}"`);
  if (names.length > 0) {
    await db.execute(sql.raw(`TRUNCATE TABLE ${names.join(', ')} RESTART IDENTITY CASCADE`));
  }
}
