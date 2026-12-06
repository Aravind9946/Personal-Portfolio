import { publicContentSchema } from '@portfolio/shared';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import * as t from '../../db/schema';
import { seedDatabase } from '../../db/seed';
import { createTestApp, testMediaBaseUrl, testSiteOrigin } from '../../test/app';
import { truncateAllTables } from '../../test/database';
import { getPublicContent, yearsBetween } from './content-service';

const ctx = createTestApp();
afterAll(() => ctx.close());

const getContent = () => request(ctx.app).get('/api/public/content');

describe('GET /api/public/content', () => {
  beforeEach(async () => {
    await truncateAllTables(ctx.db);
    await seedDatabase(ctx.db);
  });

  it('returns the seeded content in the shared shape, cached for 60 s', async () => {
    const res = await getContent();

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('public, max-age=60');
    const content = publicContentSchema.parse(res.body);

    expect(content.myProfile?.greetingText).toBe("Hi, I'm Aravind.");
    const developer = content.views.developer;
    expect(developer.heroSection?.headlineText).toBe('I build with code.');
    expect(developer.heroSection?.rotatingWords[0]).toBe('Node.js developer');
    expect(developer.sectionTexts.about?.smallHeading).toBe('ABOUT THE DEVELOPER');
    expect(developer.workExperience[0]?.highlights).toHaveLength(4);
    expect(developer.skills.skillGroups[0]?.groupName).toBe('Backend');
    expect(developer.aboutTerminalCommands[0]?.commandText).toBe('whoami');
    expect(developer.creativeWorks).toEqual([]);

    const creator = content.views.creator;
    expect(creator.creativeWorks).toHaveLength(6);
    expect(creator.beforeAfterShowcase?.mainHeading).toBe('Real footage → cinematic AI + VFX');
    expect(creator.skills.scrollingRow2.every((skill) => skill.chipColour === 'tinted')).toBe(true);
    expect(creator.aboutTerminalCommands).toEqual([]);
  });

  it('never exposes internal columns', async () => {
    const text = (await getContent()).text;
    for (const field of [
      'publishStatus',
      'createdAt',
      'updatedAt',
      'storagePath',
      'displayOrder',
    ]) {
      expect(text).not.toContain(`"${field}"`);
    }
  });

  it('can be fetched from the public site origin', async () => {
    const res = await getContent().set('Origin', testSiteOrigin);
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(testSiteOrigin);
  });

  it('hides draft entries and their highlights', async () => {
    await ctx.db
      .update(t.workExperience)
      .set({ publishStatus: 'draft' })
      .where(eq(t.workExperience.companyName, 'RealSoft'));

    const content = publicContentSchema.parse((await getContent()).body);
    const titles = content.views.developer.workExperience.map((job) => job.jobTitle);
    expect(titles).toEqual(['Independent builder']);
    expect(JSON.stringify(content)).not.toContain('SQL functions behind APIs');
  });

  it('links only files that finished uploading, with their public URL', async () => {
    const [ready, uploading] = await ctx.db
      .insert(t.uploadedFiles)
      .values([
        {
          fileType: 'image',
          storedIn: 'local_disk',
          storagePath: 'media/2026/12/portrait.jpg',
          originalFileName: 'portrait-hero.jpg',
          fileFormat: 'image/jpeg',
          fileSizeBytes: 1000,
          widthPx: 800,
          heightPx: 800,
          altText: 'Aravind smiling',
          uploadStatus: 'ready',
        },
        {
          fileType: 'image',
          storedIn: 'local_disk',
          storagePath: 'media/2026/12/half.jpg',
          originalFileName: 'half.jpg',
          fileFormat: 'image/jpeg',
          fileSizeBytes: 10,
        },
      ])
      .returning();
    await ctx.db.update(t.myProfile).set({ profilePhotoId: ready!.id });
    await ctx.db.update(t.beforeAfterShowcase).set({ beforeImageId: uploading!.id });

    const content = publicContentSchema.parse((await getContent()).body);

    expect(content.myProfile?.profilePhotoId).toBe(ready!.id);
    expect(content.uploadedFiles[ready!.id]).toMatchObject({
      url: `${testMediaBaseUrl}/media/2026/12/portrait.jpg`,
      altText: 'Aravind smiling',
      widthPx: 800,
    });
    expect(content.views.creator.beforeAfterShowcase?.beforeImageId).toBeNull();
    expect(Object.keys(content.uploadedFiles)).toEqual([ready!.id]);
  });

  it('calculates hero numbers set to "automatic"', async () => {
    await ctx.db
      .update(t.workExperience)
      .set({ startDate: '2024-02-01' })
      .where(eq(t.workExperience.companyName, 'RealSoft'));
    await ctx.db
      .update(t.heroNumbers)
      .set({ autoCalculateFrom: 'years_of_experience' })
      .where(eq(t.heroNumbers.labelText, 'Professional experience'));
    await ctx.db
      .update(t.heroNumbers)
      .set({ autoCalculateFrom: 'number_of_skills' })
      .where(eq(t.heroNumbers.labelText, 'Tools & technologies'));

    const content = await getPublicContent(ctx.db, {
      mediaPublicBaseUrl: testMediaBaseUrl,
      today: new Date('2026-12-06T00:00:00Z'),
    });
    const numbers = content.views.developer.heroSection?.heroNumbers.map((n) => n.numberValue);
    expect(numbers).toEqual(['2.8', '20', '[N]', '3']);
  });

  it('works on an empty database (nothing filled in yet)', async () => {
    await truncateAllTables(ctx.db);
    const content = publicContentSchema.parse((await getContent()).body);
    expect(content.websiteSettings).toBeNull();
    expect(content.myProfile).toBeNull();
    expect(content.views.developer.heroSection).toBeNull();
    expect(content.views.creator.workExperience).toEqual([]);
  });
});

describe('yearsBetween', () => {
  const today = new Date('2026-12-06T00:00:00Z');
  it('rounds down to one decimal from the earliest start date', () => {
    expect(yearsBetween(['2024-02-01', '2025-06-01'], today)).toBe('2.8');
    expect(yearsBetween(['2023-12-06'], today)).toBe('3');
  });
  it('returns null without any start date', () => {
    expect(yearsBetween([], today)).toBeNull();
  });
});

describe('POST /api/public/contact', () => {
  const message = {
    senderName: 'Priya',
    senderEmail: 'priya@example.com',
    reasonForContact: 'job_opportunity',
    interestedIn: 'developer',
    messageText: 'We have a Node.js role you might like.',
    website: '',
  };

  let app: ReturnType<typeof createTestApp>;
  beforeEach(async () => {
    app = createTestApp(); // fresh rate-limit counters
    await truncateAllTables(app.db);
    return () => app.close();
  });

  const send = (body: unknown) =>
    request(app.app)
      .post('/api/public/contact')
      .set('Origin', testSiteOrigin)
      .set('User-Agent', 'Test browser')
      .send(body as object);

  it('saves a valid message as new, storing a hashed IP and never the real one', async () => {
    const res = await send({ ...message, readStatus: 'read' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true });
    const [row] = await app.db.select().from(t.contactFormMessages);
    expect(row).toMatchObject({
      senderName: 'Priya',
      reasonForContact: 'job_opportunity',
      interestedIn: 'developer',
      readStatus: 'new',
      senderBrowser: 'Test browser',
    });
    expect(row!.senderIpHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toMatch(/127\.0\.0\.1|::1/);
  });

  it('pretends to accept honeypot spam but saves nothing', async () => {
    const res = await send({ ...message, website: 'https://spam.example' });
    expect(res.status).toBe(201);
    expect(await app.db.$count(t.contactFormMessages)).toBe(0);
  });

  it('returns 400 with the bad fields', async () => {
    const res = await send({ ...message, senderEmail: 'nope', messageText: 'hi' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['messageText', 'senderEmail']);
    expect(await app.db.$count(t.contactFormMessages)).toBe(0);
  });

  it('refuses form posts that are not JSON (415)', async () => {
    const res = await request(app.app).post('/api/public/contact').type('form').send(message);
    expect(res.status).toBe(415);
  });

  it('allows 5 messages an hour per IP, then 429', async () => {
    for (let i = 1; i <= 5; i += 1) {
      expect((await send(message)).status, `message ${i}`).toBe(201);
    }
    const sixth = await send(message);
    expect(sixth.status).toBe(429);
    expect(sixth.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(await app.db.$count(t.contactFormMessages)).toBe(5);
  });
});
