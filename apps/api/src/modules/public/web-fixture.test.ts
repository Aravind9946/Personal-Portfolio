import { publicContentSchema } from '@portfolio/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '../../db/seed';
import { createTestDatabase, truncateAllTables } from '../../test/database';
import { getPublicContent } from './content-service';

/**
 * The public site builds from `apps/web/src/data/fixture-content.json` when no API is set up.
 * That file is `GET /api/public/content` for the seed data, with ids made stable. This test keeps
 * it in step with the seed: after changing the seed or the content shape, run
 * `pnpm --filter api test -u` to rewrite it.
 */
const fixturePath = '../../../../web/src/data/fixture-content.json';

const { db, close } = createTestDatabase();
beforeAll(async () => {
  await truncateAllTables(db);
  await seedDatabase(db);
});
afterAll(close);

/** Replaces every uuid with `00000000-0000-4000-8000-<n>`, in order of first appearance. */
function stableIds(json: string): string {
  const ids = new Map<string, string>();
  return json.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (uuid) => {
    if (!ids.has(uuid))
      ids.set(uuid, `00000000-0000-4000-8000-${String(ids.size + 1).padStart(12, '0')}`);
    return ids.get(uuid)!;
  });
}

describe('web fixture', () => {
  it('matches the public content of the seed data', async () => {
    const content = await getPublicContent(db, {
      mediaPublicBaseUrl: 'http://localhost:4000',
      today: new Date('2026-12-01T00:00:00Z'),
    });
    const json = stableIds(JSON.stringify(content, null, 2));
    expect(publicContentSchema.safeParse(JSON.parse(json)).success).toBe(true);
    await expect(`${json}\n`).toMatchFileSnapshot(fixturePath);
  });
});
