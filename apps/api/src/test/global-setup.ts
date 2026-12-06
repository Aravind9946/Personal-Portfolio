import { runMigrations } from '../db/migrate';
import { readTestDatabaseUrl } from './database';

/** Runs once before all API tests: brings the test database up to the latest migration. */
export default async function setup() {
  await runMigrations(readTestDatabaseUrl());
}
