import { getTableName, is, sql } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase, truncateAllTables } from '../test/database';
import * as schema from './schema';

const tables = (Object.values(schema) as unknown[]).filter((value): value is PgTable =>
  is(value, PgTable),
);
const { db, close } = createTestDatabase();

afterAll(close);

/** docs/PLAN.md §4: every content table, by its plain-English name. */
const expectedTables = [
  'about_terminal_commands',
  'admin_users',
  'before_after_showcase',
  'contact_form_messages',
  'creative_works',
  'creator_links',
  'creator_passions',
  'dev_projects',
  'hero_numbers',
  'hero_rotating_words',
  'hero_section',
  'login_passwords',
  'login_sessions',
  'my_profile',
  'publish_history',
  'section_texts',
  'skill_groups',
  'skills',
  'social_media_links',
  'uploaded_files',
  'verification_codes',
  'website_settings',
  'work_experience',
  'work_experience_highlights',
];

describe('schema naming rules (docs/PLAN.md §4.1)', () => {
  it('defines exactly the planned tables', () => {
    expect(tables.map((table) => getTableName(table)).sort()).toEqual(expectedTables);
  });

  const columns = tables.flatMap((table) => {
    const config = getTableConfig(table);
    return config.columns.map((column) => ({
      table: config.name,
      name: column.name,
      type: column.getSQLType(),
      isForeignKey: config.foreignKeys.some((fk) =>
        fk.reference().columns.some((c) => c.name === column.name),
      ),
    }));
  });

  it('uses lowercase snake_case names with no jargon', () => {
    const banned = /(^|_)(persona|eyebrow|cta|og|meta|kind|slug|org)(_|$)/;
    for (const name of [...expectedTables, ...columns.map((column) => column.name)]) {
      expect(name).toMatch(/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/);
      expect(name).not.toMatch(banned);
    }
  });

  it('gives every table id, created_at and updated_at', () => {
    for (const table of expectedTables) {
      const names = columns.filter((column) => column.table === table).map((c) => c.name);
      expect(names).toEqual(expect.arrayContaining(['id', 'created_at', 'updated_at']));
    }
  });

  it('starts yes/no columns with is_ or show_', () => {
    for (const column of columns.filter((c) => c.type === 'boolean')) {
      expect(column.name, `${column.table}.${column.name}`).toMatch(/^(is|show)_/);
    }
  });

  it('ends links to other tables with _id', () => {
    for (const column of columns.filter((c) => c.isForeignKey)) {
      expect(column.name, `${column.table}.${column.name}`).toMatch(/_id$/);
    }
  });

  it('ends dates with _date and timestamps with _at', () => {
    for (const column of columns) {
      if (column.type === 'date') expect(column.name).toMatch(/_date$/);
      if (column.type.startsWith('timestamp')) expect(column.name).toMatch(/_at$/);
    }
  });
});

describe('migrated database', () => {
  beforeEach(() => truncateAllTables(db));

  it('has every table and column defined in the Drizzle schema', async () => {
    const rows = await db.execute<{ table_name: string; column_name: string }>(sql`
      SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'
    `);
    const actual = new Set(rows.map((row) => `${row.table_name}.${row.column_name}`));

    for (const table of tables) {
      const config = getTableConfig(table);
      for (const column of config.columns) {
        expect(actual.has(`${config.name}.${column.name}`), `${config.name}.${column.name}`).toBe(
          true,
        );
      }
    }
  });

  it('keeps single-row tables to one row', async () => {
    await db.insert(schema.websiteSettings).values({});
    await expect(db.insert(schema.websiteSettings).values({})).rejects.toThrow();
    await db.insert(schema.myProfile).values({});
    await expect(db.insert(schema.myProfile).values({})).rejects.toThrow();
  });

  it('allows only one hero section per view', async () => {
    await db.insert(schema.heroSection).values({ view: 'developer' });
    await expect(db.insert(schema.heroSection).values({ view: 'developer' })).rejects.toThrow();
  });

  it('allows only one command or passion to be shown first', async () => {
    await db
      .insert(schema.aboutTerminalCommands)
      .values([
        { commandText: 'whoami', isShownFirst: true },
        { commandText: 'ls stack' },
        { commandText: 'cat goals' },
      ]);
    await expect(
      db.insert(schema.aboutTerminalCommands).values({ commandText: 'x', isShownFirst: true }),
    ).rejects.toThrow();
  });

  it('rejects a moving row other than 1 or 2 and a bad colour', async () => {
    await expect(
      db.insert(schema.skills).values({ view: 'developer', skillName: 'X', scrollingRow: 3 }),
    ).rejects.toThrow();
    await expect(
      db
        .insert(schema.creativeWorks)
        .values({ workType: 'ad', title: 'X', placeholderColourStart: 'red' }),
    ).rejects.toThrow();
  });

  it('deletes highlights with their job, and clears file links when a file is deleted', async () => {
    const [job] = await db
      .insert(schema.workExperience)
      .values({ view: 'developer', jobTitle: 'Developer' })
      .returning();
    await db
      .insert(schema.workExperienceHighlights)
      .values({ workExperienceId: job!.id, title: 'Front end' });
    await db.delete(schema.workExperience);
    expect(await db.select().from(schema.workExperienceHighlights)).toHaveLength(0);

    const [file] = await db
      .insert(schema.uploadedFiles)
      .values({
        fileType: 'image',
        storedIn: 'local_disk',
        storagePath: 'media/test.jpg',
        originalFileName: 'test.jpg',
        fileFormat: 'image/jpeg',
        fileSizeBytes: 10,
      })
      .returning();
    await db.insert(schema.myProfile).values({ profilePhotoId: file!.id });
    await db.delete(schema.uploadedFiles);
    const [profile] = await db.select().from(schema.myProfile);
    expect(profile?.profilePhotoId).toBeNull();
  });

  it('sets updated_at when a row changes', async () => {
    const [created] = await db.insert(schema.myProfile).values({ fullName: 'A' }).returning();
    await new Promise((resolve) => setTimeout(resolve, 10));
    const [updated] = await db.update(schema.myProfile).set({ fullName: 'B' }).returning();
    expect(updated!.updatedAt.getTime()).toBeGreaterThan(created!.updatedAt.getTime());
  });
});
