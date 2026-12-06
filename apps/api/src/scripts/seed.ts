import { createDatabase, readDatabaseUrl } from '../db/client';
import { hasContent, seedDatabase } from '../db/seed';

// `pnpm db:seed`: fills an empty database with the design copy.
// `pnpm db:seed --reset`: replaces existing website content (messages and media are kept).
try {
  process.loadEnvFile();
} catch {
  // no .env file: fine
}

const reset = process.argv.includes('--reset');
const { db, close } = createDatabase(readDatabaseUrl(), { maxConnections: 1 });

try {
  if ((await hasContent(db)) && !reset) {
    console.warn(
      'The database already has website content; nothing changed.\n' +
        'To replace it with the design copy, run: pnpm db:seed --reset',
    );
  } else {
    await seedDatabase(db);
    console.warn(reset ? 'Website content reset to the design copy.' : 'Seed data inserted.');
  }
} finally {
  await close();
}
