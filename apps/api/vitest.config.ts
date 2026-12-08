import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // Migrates the test database once per run (needs TEST_DATABASE_URL).
    globalSetup: ['./src/test/global-setup.ts'],
    // Test files share one database, so run them one at a time.
    fileParallelism: false,
    // Signing in hashes a password on purpose slowly; `pnpm test` also runs the other workspaces.
    hookTimeout: 30_000,
  },
});
