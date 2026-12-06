import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as t from '../../db/schema';
import { seedDatabase } from '../../db/seed';
import { createTestApp, signInAsAdmin } from '../../test/app';
import { truncateAllTables } from '../../test/database';

const ctx = createTestApp();
let cookie: string;

beforeAll(async () => {
  await truncateAllTables(ctx.db);
  cookie = await signInAsAdmin(ctx);
});
afterAll(() => ctx.close());

/** Content tables only: keeps the admin login between tests. */
async function resetContent() {
  await ctx.db.delete(t.contactFormMessages);
  await seedDatabase(ctx.db);
}

const api = {
  get: (path: string) => request(ctx.app).get(`/api/admin${path}`).set('Cookie', cookie),
  post: (path: string, body: object) =>
    request(ctx.app).post(`/api/admin${path}`).set('Cookie', cookie).send(body),
  put: (path: string, body: object) =>
    request(ctx.app).put(`/api/admin${path}`).set('Cookie', cookie).send(body),
  patch: (path: string, body: object) =>
    request(ctx.app).patch(`/api/admin${path}`).set('Cookie', cookie).send(body),
  delete: (path: string) => request(ctx.app).delete(`/api/admin${path}`).set('Cookie', cookie),
};

// --- Ordered lists: same routes for each -------------------------------------------------------

const lists = [
  {
    path: '/skills',
    create: { view: 'developer', skillName: 'Docker' },
    update: { description: 'Containers for every project.', scrollingRow: 2 },
    view: 'developer',
  },
  {
    path: '/skill-groups',
    create: { view: 'creator', groupName: 'Photography' },
    update: { introText: 'Stills and colour.' },
    view: 'creator',
  },
  {
    path: '/about-terminal-commands',
    create: { commandText: 'cat hobbies', outputLines: ['singing', 'astronomy'] },
    update: { outputLines: ['singing'] },
  },
  {
    path: '/creator-links',
    create: { linkType: 'blog', title: 'Stars in Malayalam' },
    update: { linkUrl: 'https://example.com/blog' },
  },
  {
    path: '/creator-passions',
    create: { passionName: 'Cooking' },
    update: { description: 'Weekend experiments.' },
  },
  {
    path: '/dev-projects',
    create: { projectTitle: 'Portfolio API', urlName: 'portfolio-api' },
    update: { technologiesUsed: ['Node.js', 'PostgreSQL'], publishStatus: 'live' },
  },
  {
    path: '/creative-works',
    create: { workType: 'reel', title: 'Night sky timelapse' },
    update: { placeholderColourStart: '#141F4D', publishStatus: 'live' },
  },
] as const;

describe.each(lists)('$path', ({ path, create, update, ...rest }) => {
  beforeEach(resetContent);
  const view = 'view' in rest ? rest.view : undefined;

  it('creates at the end of the list, reads, updates and deletes', async () => {
    const created = await api.post(path, create);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject(create);
    const id: string = created.body.id;

    const list = await api.get(view ? `${path}?view=${view}` : path);
    expect(list.status).toBe(200);
    expect(list.body.items.at(-1).id).toBe(id);

    expect((await api.get(`${path}/${id}`)).body).toMatchObject(create);

    const updated = await api.patch(`${path}/${id}`, update);
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ ...create, ...update });

    expect((await api.delete(`${path}/${id}`)).status).toBe(204);
    expect((await api.get(`${path}/${id}`)).status).toBe(404);
    expect((await api.delete(`${path}/${id}`)).status).toBe(404);
  });

  it('reorders', async () => {
    const first = (await api.post(path, create)).body.id as string;
    const second = (await api.post(path, { ...create, ...uniqueVariant(path) })).body.id as string;

    expect((await api.put(`${path}/reorder`, { ids: [second, first] })).status).toBe(204);
    expect((await api.get(`${path}/${second}`)).body.displayOrder).toBe(0);
    expect((await api.get(`${path}/${first}`)).body.displayOrder).toBe(1);
  });

  it('rejects a bad body with 400 and per-field messages', async () => {
    const res = await api.post(path, {});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect(Object.keys(res.body.error.fields).length).toBeGreaterThan(0);
  });
});

/** A second row that doesn't clash with unique columns. */
function uniqueVariant(path: string): object {
  return path === '/dev-projects' ? { urlName: 'second-project' } : {};
}

describe('list rules', () => {
  beforeEach(resetContent);

  it('keeps only one "shown first" passion', async () => {
    const res = await api.post('/creator-passions', { passionName: 'Cooking', isShownFirst: true });
    expect(res.status).toBe(201);
    const shownFirst = await ctx.db
      .select({ name: t.creatorPassions.passionName })
      .from(t.creatorPassions)
      .where(eq(t.creatorPassions.isShownFirst, true));
    expect(shownFirst).toEqual([{ name: 'Cooking' }]);
  });

  it('refuses a duplicate project address (409) and a missing linked file (400)', async () => {
    await api.post('/dev-projects', { projectTitle: 'A', urlName: 'same' });
    const duplicate = await api.post('/dev-projects', { projectTitle: 'B', urlName: 'same' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('ALREADY_EXISTS');

    const missingFile = await api.post('/dev-projects', {
      projectTitle: 'C',
      urlName: 'c',
      coverImageId: '6f1f3c39-5c52-4b0b-9a43-1f0a8f3c2a11',
    });
    expect(missingFile.status).toBe(400);
    expect(missingFile.body.error.code).toBe('INVALID_REFERENCE');
  });

  it('refuses a reorder with an unknown id', async () => {
    const res = await api.put('/skills/reorder', { ids: ['6f1f3c39-5c52-4b0b-9a43-1f0a8f3c2a11'] });
    expect(res.status).toBe(404);
  });

  it('adds a skill quickly from the Overview with just view and name', async () => {
    const res = await api.post('/skills', { view: 'developer', skillName: 'Docker' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ chipColour: 'normal', showAsCard: false, scrollingRow: null });
  });
});

// --- Work experience with highlights ------------------------------------------------------------

describe('/work-experience', () => {
  beforeEach(resetContent);

  it('lists entries with their highlights per view', async () => {
    const res = await api.get('/work-experience?view=developer');
    expect(res.body.items.map((job: { jobTitle: string }) => job.jobTitle)).toEqual([
      'Software Developer',
      'Independent builder',
    ]);
    expect(res.body.items[0].highlights).toHaveLength(4);
  });

  it('creates with highlights, replaces them on update, and checks dates', async () => {
    const created = await api.post('/work-experience', {
      view: 'developer',
      jobTitle: 'Intern',
      startDate: '2022-01-01',
      endDate: '2022-06-30',
      highlights: [{ title: 'Reports', description: 'SQL reports.' }],
    });
    expect(created.status).toBe(201);
    expect(created.body.highlights).toEqual([
      expect.objectContaining({ title: 'Reports', description: 'SQL reports.' }),
    ]);

    const id = created.body.id as string;
    const updated = await api.patch(`/work-experience/${id}`, {
      highlights: [
        { title: 'APIs', description: '' },
        { title: 'Backups', description: '' },
      ],
    });
    expect(updated.body.highlights.map((h: { title: string }) => h.title)).toEqual([
      'APIs',
      'Backups',
    ]);
    expect(updated.body.jobTitle).toBe('Intern');

    const badDates = await api.patch(`/work-experience/${id}`, {
      startDate: '2023-01-01',
      endDate: '2022-01-01',
    });
    expect(badDates.status).toBe(400);
    expect(badDates.body.error.fields).toHaveProperty('endDate');
  });

  it('deletes an entry with its highlights', async () => {
    const [job] = await ctx.db
      .select()
      .from(t.workExperience)
      .where(eq(t.workExperience.companyName, 'RealSoft'));
    expect((await api.delete(`/work-experience/${job!.id}`)).status).toBe(204);
    expect(
      await ctx.db.$count(
        t.workExperienceHighlights,
        eq(t.workExperienceHighlights.workExperienceId, job!.id),
      ),
    ).toBe(0);
  });
});

// --- One-row tables, hero, section texts, social links ---------------------------------------

describe('single-row tables', () => {
  beforeEach(resetContent);

  it('reads and saves website settings', async () => {
    const current = (await api.get('/website-settings')).body;
    const { id: _id, createdAt: _c, updatedAt: _u, ...fields } = current;
    const res = await api.put('/website-settings', { ...fields, showOpenToWorkBadge: true });
    expect(res.status).toBe(200);
    expect(res.body.showOpenToWorkBadge).toBe(true);
    expect(await ctx.db.$count(t.websiteSettings)).toBe(1);
  });

  it('creates my profile when none exists yet', async () => {
    await ctx.db.delete(t.myProfile);
    expect((await api.get('/my-profile')).body).toBeNull();
    const res = await api.put('/my-profile', {
      fullName: 'Aravind',
      greetingText: "Hi, I'm Aravind.",
      profilePhotoId: null,
    });
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Aravind');
  });

  it('validates the before/after showcase', async () => {
    const res = await api.put('/before-after-showcase', { smallHeading: 'x' });
    expect(res.status).toBe(400);
  });
});

describe('/hero-section/:view', () => {
  beforeEach(resetContent);

  it('returns the hero with words and numbers, and replaces them on save', async () => {
    const current = (await api.get('/hero-section/creator')).body;
    expect(current.rotatingWords).toEqual(['Singer', 'Filmmaker', 'AI video artist', 'Actor']);

    const res = await api.put('/hero-section/creator', {
      headlineText: 'I tell stories.',
      introParagraph: current.introParagraph,
      mainButtonText: 'Explore my creative work',
      secondButtonText: "Let's connect",
      seoPageTitle: 'Aravind · Creator',
      seoPageDescription: '',
      shareImageId: null,
      rotatingWords: ['Singer', 'Actor'],
      heroNumbers: [
        {
          numberValue: '40',
          numberSuffix: '+',
          labelText: 'Songs posted',
          autoCalculateFrom: null,
        },
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.rotatingWords).toEqual(['Singer', 'Actor']);
    expect(res.body.heroNumbers).toHaveLength(1);
    expect(res.body.seoPageTitle).toBe('Aravind · Creator');
  });

  it('rejects an unknown view', async () => {
    expect((await api.get('/hero-section/both')).status).toBe(400);
  });
});

describe('/section-texts', () => {
  beforeEach(resetContent);

  it('lists per view and saves one section', async () => {
    const list = await api.get('/section-texts?view=creator');
    expect(list.body.items).toHaveLength(5);

    const res = await api.put('/section-texts/developer/skills', {
      smallHeading: 'SKILLS',
      mainHeading: 'My dev toolkit, always growing',
      paragraphs: ['New paragraph.'],
    });
    expect(res.status).toBe(200);
    expect(res.body.paragraphs).toEqual(['New paragraph.']);
  });
});

describe('/social-media-links', () => {
  beforeEach(resetContent);

  it('replaces the whole list in the given order', async () => {
    const res = await api.put('/social-media-links', {
      links: [
        { platformName: 'youtube', buttonText: 'YouTube', linkUrl: 'https://youtube.com/@x' },
        { platformName: 'github', buttonText: 'GitHub' },
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.items.map((link: { buttonText: string }) => link.buttonText)).toEqual([
      'YouTube',
      'GitHub',
    ]);
  });

  it('rejects links that are not http(s)', async () => {
    const res = await api.put('/social-media-links', {
      links: [{ platformName: 'other', buttonText: 'X', linkUrl: 'javascript:alert(1)' }],
    });
    expect(res.status).toBe(400);
  });
});

// --- Messages and overview ---------------------------------------------------------------------

describe('/contact-form-messages', () => {
  beforeEach(async () => {
    await resetContent();
    const base = Date.parse('2026-12-01T10:00:00Z');
    await ctx.db.insert(t.contactFormMessages).values(
      Array.from({ length: 5 }, (_, i) => ({
        senderName: `Sender ${i}`,
        senderEmail: `s${i}@example.com`,
        reasonForContact: 'just_saying_hi' as const,
        interestedIn: 'developer' as const,
        messageText: 'Hello there, nice site!',
        senderIpHash: 'abc',
        receivedAt: new Date(base + i * 60_000),
      })),
    );
  });

  it('pages newest first and hides the IP hash', async () => {
    const first = await api.get('/contact-form-messages?limit=2');
    expect(first.body.items.map((m: { senderName: string }) => m.senderName)).toEqual([
      'Sender 4',
      'Sender 3',
    ]);
    expect(first.body.items[0]).not.toHaveProperty('senderIpHash');

    const second = await api.get(`/contact-form-messages?limit=2&cursor=${first.body.nextCursor}`);
    expect(second.body.items.map((m: { senderName: string }) => m.senderName)).toEqual([
      'Sender 2',
      'Sender 1',
    ]);

    const last = await api.get(`/contact-form-messages?limit=2&cursor=${second.body.nextCursor}`);
    expect(last.body.items).toHaveLength(1);
    expect(last.body.nextCursor).toBeNull();
  });

  it('marks as read, filters by status, and deletes', async () => {
    const [message] = (await api.get('/contact-form-messages')).body.items;
    const marked = await api.patch(`/contact-form-messages/${message.id}`, { readStatus: 'read' });
    expect(marked.body.readStatus).toBe('read');

    expect((await api.get('/contact-form-messages?readStatus=new')).body.items).toHaveLength(4);
    expect((await api.delete(`/contact-form-messages/${message.id}`)).status).toBe(204);
    expect((await api.get(`/contact-form-messages/${message.id}`)).status).toBe(404);
  });

  it('rejects a broken cursor', async () => {
    expect((await api.get('/contact-form-messages?cursor=nonsense')).status).toBe(400);
  });
});

describe('/overview', () => {
  beforeEach(resetContent);

  it('counts skills, ready files and new messages', async () => {
    await ctx.db.insert(t.contactFormMessages).values({
      senderName: 'A',
      senderEmail: 'a@example.com',
      reasonForContact: 'collaboration',
      interestedIn: 'creator',
      messageText: 'Let us make a film.',
    });
    const res = await api.get('/overview');
    expect(res.body).toEqual({
      numberOfSkills: await ctx.db.$count(t.skills),
      numberOfFiles: 0,
      newMessages: 1,
      lastPublishedAt: null,
    });
  });
});
