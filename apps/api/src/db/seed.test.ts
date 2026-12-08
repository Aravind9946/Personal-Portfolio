import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDatabase, truncateAllTables } from '../test/database';
import * as schema from './schema';
import { hasContent, seedDatabase } from './seed';

const { db, close } = createTestDatabase();

beforeAll(async () => {
  await truncateAllTables(db);
});
afterAll(close);

describe('seedDatabase', () => {
  it('fills an empty database with the design copy', async () => {
    expect(await hasContent(db)).toBe(false);
    await seedDatabase(db);
    expect(await hasContent(db)).toBe(true);

    const [profile] = await db.select().from(schema.myProfile);
    expect(profile?.greetingText).toBe("Hi, I'm Aravind.");

    const heroes = await db.select().from(schema.heroSection).orderBy(asc(schema.heroSection.view));
    expect(heroes.map((hero) => hero.headlineText)).toEqual([
      'I build with code.',
      'I tell stories.',
    ]);

    const words = await db
      .select()
      .from(schema.heroRotatingWords)
      .where(eq(schema.heroRotatingWords.view, 'developer'))
      .orderBy(asc(schema.heroRotatingWords.displayOrder));
    expect(words.map((word) => word.wordText)).toEqual([
      'Node.js developer',
      'SQL problem-solver',
      'AI-native builder',
      'DevOps tinkerer',
    ]);
  });

  it('links highlights and skills to their parents', async () => {
    const [job] = await db
      .select()
      .from(schema.workExperience)
      .where(eq(schema.workExperience.companyName, 'RealSoft'));
    const highlights = await db
      .select()
      .from(schema.workExperienceHighlights)
      .where(eq(schema.workExperienceHighlights.workExperienceId, job!.id))
      .orderBy(asc(schema.workExperienceHighlights.displayOrder));
    expect(highlights.map((h) => h.title)).toEqual([
      'Front end',
      'SQL functions behind APIs',
      'Complex data work',
      'Database operations',
    ]);

    const [backend] = await db
      .select()
      .from(schema.skillGroups)
      .where(eq(schema.skillGroups.groupName, 'Backend'));
    const cards = await db
      .select({ name: schema.skills.skillName })
      .from(schema.skills)
      .where(eq(schema.skills.skillGroupId, backend!.id));
    expect(cards.map((c) => c.name)).toEqual(
      expect.arrayContaining(['Node.js', 'Express', 'Bun.js']),
    );
  });

  it('has the expected number of rows per list', async () => {
    const count = async (table: Parameters<typeof db.$count>[0]) => db.$count(table);
    expect(await count(schema.sectionTexts)).toBe(10);
    expect(await count(schema.heroNumbers)).toBe(8);
    expect(await count(schema.workExperience)).toBe(7);
    expect(await count(schema.creatorPassions)).toBe(9);
    expect(await count(schema.creativeWorks)).toBe(6);
    expect(await count(schema.socialMediaLinks)).toBe(4);
  });

  it('can run again without duplicating content, and keeps messages', async () => {
    await db.insert(schema.contactFormMessages).values({
      senderName: 'Test',
      senderEmail: 'test@example.com',
      reasonForContact: 'just_saying_hi',
      interestedIn: 'developer',
      messageText: 'Hello',
    });

    await seedDatabase(db);

    expect(await db.$count(schema.websiteSettings)).toBe(1);
    expect(await db.$count(schema.workExperience)).toBe(7);
    expect(await db.$count(schema.contactFormMessages)).toBe(1);
  });
});
