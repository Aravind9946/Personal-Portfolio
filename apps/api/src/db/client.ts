import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { z } from 'zod';
import * as schema from './schema';

const databaseUrlSchema = z
  .string()
  .regex(/^postgres(ql)?:\/\//, 'must be a postgres:// connection string');

/**
 * Reads DATABASE_URL. Errors name the variable only, never its value.
 * Tests pass their own source (TEST_DATABASE_URL), see src/test/database.ts.
 */
export function readDatabaseUrl(
  source: NodeJS.ProcessEnv = process.env,
  name: 'DATABASE_URL' | 'TEST_DATABASE_URL' = 'DATABASE_URL',
): string {
  const result = databaseUrlSchema.safeParse(source[name]);
  if (!result.success) {
    throw new Error(`Missing or invalid environment variable: ${name}`);
  }
  return result.data;
}

export function createDatabase(url: string, options: { maxConnections?: number } = {}) {
  const connection = postgres(url, {
    max: options.maxConnections ?? 10,
    // Silence "relation already exists, skipping"-style notices from migrations.
    onnotice: () => {},
  });
  const db = drizzle(connection, { schema });
  return { db, close: () => connection.end() };
}

export type Database = ReturnType<typeof createDatabase>['db'];
