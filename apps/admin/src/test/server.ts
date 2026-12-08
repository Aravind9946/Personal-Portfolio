import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function freshContent() {
  return {
    websiteSettings: {
      websiteTitle: 'Aravind',
      seoDescription: '',
      shareImageId: null as string | null,
      defaultTheme: 'dark',
      defaultView: 'developer',
      contactEmail: '',
      footerText: '',
      showOpenToWorkBadge: true,
      openToWorkBadgeText: 'Open to developer roles',
      visibleSections: {},
    },
    myProfile: {
      fullName: 'Aravind',
      greetingText: "Hi, I'm Aravind.",
      profilePhotoId: null as string | null,
    },
    hero: {
      developer: {
        view: 'developer',
        headlineText: 'I build with code.',
        introParagraph: 'Intro',
        mainButtonText: 'Explore',
        secondButtonText: "Let's talk",
        seoPageTitle: '',
        seoPageDescription: '',
        shareImageId: null,
        rotatingWords: ['Developer'],
        heroNumbers: [],
      },
      creator: {
        view: 'creator',
        headlineText: 'I tell stories.',
        introParagraph: '',
        mainButtonText: '',
        secondButtonText: '',
        seoPageTitle: '',
        seoPageDescription: '',
        shareImageId: null,
        rotatingWords: [],
        heroNumbers: [],
      },
    } as Record<string, Record<string, unknown>>,
    skills: [
      { id: id(1), view: 'developer', skillName: 'Node.js' },
      { id: id(2), view: 'developer', skillName: 'Express' },
    ],
    jobs: [
      {
        id: id(10),
        view: 'developer',
        jobTitle: 'Software Developer',
        companyName: 'RealSoft',
        companyNote: 'Formerly Coral Business Solution',
        startDate: null,
        endDate: null,
        isCurrentJob: true,
        publishStatus: 'live',
        extraInfo: '',
        shortDescription: '',
        badgeText: '',
        isOpenByDefault: false,
        highlights: [] as { id: string; title: string; description: string }[],
      },
      {
        id: id(11),
        view: 'developer',
        jobTitle: 'Independent builder',
        companyName: '',
        companyNote: 'Node.js & AI projects',
        startDate: null,
        endDate: null,
        isCurrentJob: true,
        publishStatus: 'draft',
        extraInfo: '',
        shortDescription: '',
        badgeText: '',
        isOpenByDefault: false,
        highlights: [] as { id: string; title: string; description: string }[],
      },
    ],
    socialLinks: [
      {
        id: id(20),
        platformName: 'github',
        buttonText: 'GitHub',
        mobileButtonText: 'GH',
        linkUrl: 'https://github.com/example',
      },
    ] as Record<string, unknown>[],
    sectionTexts: [
      {
        view: 'developer',
        sectionName: 'about',
        smallHeading: 'About the developer',
        mainHeading: 'Developer by profession.',
        paragraphs: ['First paragraph.'],
        extraDetails: { terminalTitle: 'aravind@portfolio: ~', keptKey: 'kept' },
      },
    ] as Record<string, unknown>[],
    lists: {
      'about-terminal-commands': [
        { id: id(30), commandText: 'whoami', outputLines: ['Aravind'], isShownFirst: true },
        { id: id(31), commandText: 'ls stack', outputLines: ['node'], isShownFirst: false },
      ],
      'creator-links': [],
      'creator-passions': [],
      'skill-groups': [
        { id: id(40), view: 'developer', groupName: 'Backend', introText: 'APIs and services.' },
      ],
      'dev-projects': [],
      'creative-works': [
        {
          id: id(50),
          workType: 'song',
          title: 'Old cover',
          creditsText: 'Vocals · BandLab',
          videoFileId: null,
          thumbnailImageId: null,
          audioFileId: null,
          externalVideoUrl: '',
          placeholderColourStart: null,
          placeholderColourEnd: null,
          isNowSinging: true,
          publishStatus: 'live',
        },
      ],
    } as Record<string, Record<string, unknown>[]>,
    showcase: null as Record<string, unknown> | null,
    messages: [] as Record<string, unknown>[],
    /** Where each file is used on the site (DELETE answers 409 for these). */
    fileUsage: {} as Record<string, string[]>,
    files: [] as Record<string, unknown>[],
    latestPublish: null as Record<string, unknown> | null,
    lastPublishedAt: null as string | null,
    nextId: 100,
  };
}

/** Fake API state for one test (reset after each). */
export const fakeApi = {
  signedIn: false,
  newMessages: 0,
  admin: { id: id(99), name: 'Aravind', email: 'admin@example.com' },
  /** Made-up password the fake change-password endpoint expects. */
  adminPassword: 'current-test-value',
  content: freshContent(),
  /** Requests the app made: `METHOD /path` → body. */
  calls: [] as { method: string; path: string; body: unknown }[],
  reset() {
    this.signedIn = false;
    this.newMessages = 0;
    this.adminPassword = 'current-test-value';
    this.content = freshContent();
    this.calls = [];
  },
};

const unauthorized = () =>
  HttpResponse.json(
    { error: { code: 'UNAUTHORIZED', message: 'Sign in to continue.' } },
    { status: 401 },
  );

/** Admin route handler that requires the fake session and records the call. */
const admin = (
  method: 'get' | 'post' | 'put' | 'patch' | 'delete',
  path: string,
  respond: (args: {
    params: Record<string, string>;
    body: unknown;
    url: URL;
  }) => Response | Promise<Response>,
) =>
  http[method](`*/api/admin${path}`, async ({ request, params }) => {
    if (!fakeApi.signedIn) return unauthorized();
    const text = method === 'get' ? '' : await request.text();
    const isJson = request.headers.get('content-type')?.includes('application/json');
    const body: unknown = text && isJson ? JSON.parse(text) : undefined;
    const url = new URL(request.url);
    fakeApi.calls.push({ method: method.toUpperCase(), path: url.pathname, body });
    return respond({ params: params as Record<string, string>, body, url });
  });

export const handlers = [
  http.get('*/api/auth/get-session', () =>
    HttpResponse.json(
      fakeApi.signedIn
        ? {
            user: { ...fakeApi.admin, emailVerified: false, createdAt: '', updatedAt: '' },
            session: { id: 's1', userId: fakeApi.admin.id, expiresAt: '2099-01-01T00:00:00Z' },
          }
        : null,
    ),
  ),
  http.post('*/api/auth/change-password', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    fakeApi.calls.push({ method: 'POST', path: '/api/auth/change-password', body });
    if (body.currentPassword !== fakeApi.adminPassword) {
      return HttpResponse.json(
        { code: 'INVALID_PASSWORD', message: 'Invalid password' },
        { status: 400 },
      );
    }
    fakeApi.adminPassword = String(body.newPassword);
    return HttpResponse.json({ token: null, user: fakeApi.admin });
  }),
  http.post('*/api/auth/revoke-other-sessions', () => {
    fakeApi.calls.push({
      method: 'POST',
      path: '/api/auth/revoke-other-sessions',
      body: undefined,
    });
    return HttpResponse.json({ status: true });
  }),
  http.post('*/api/auth/sign-out', () => {
    fakeApi.signedIn = false;
    return HttpResponse.json({ success: true });
  }),

  admin('get', '/overview', () =>
    HttpResponse.json({
      numberOfSkills: fakeApi.content.skills.length,
      numberOfFiles: fakeApi.content.files.length,
      newMessages:
        fakeApi.newMessages + fakeApi.content.messages.filter((m) => m.readStatus === 'new').length,
      lastPublishedAt: fakeApi.content.lastPublishedAt,
    }),
  ),
  admin('get', '/website-settings', () => HttpResponse.json(fakeApi.content.websiteSettings)),
  admin('put', '/website-settings', ({ body }) => {
    fakeApi.content.websiteSettings = body as typeof fakeApi.content.websiteSettings;
    return HttpResponse.json(body as Record<string, unknown>);
  }),
  admin('get', '/my-profile', () => HttpResponse.json(fakeApi.content.myProfile)),
  admin('put', '/my-profile', ({ body }) => {
    fakeApi.content.myProfile = body as typeof fakeApi.content.myProfile;
    return HttpResponse.json(body as Record<string, unknown>);
  }),
  admin('get', '/hero-section/:view', ({ params }) =>
    HttpResponse.json(fakeApi.content.hero[params.view!] ?? null),
  ),
  admin('put', '/hero-section/:view', ({ params, body }) => {
    fakeApi.content.hero[params.view!] = { view: params.view, ...(body as object) };
    return HttpResponse.json(fakeApi.content.hero[params.view!]);
  }),
  admin('get', '/skills', ({ url }) =>
    HttpResponse.json({
      items: fakeApi.content.skills.filter((s) => s.view === url.searchParams.get('view')),
    }),
  ),
  admin('post', '/skills', ({ body }) => {
    const skill = {
      id: id(fakeApi.content.nextId++),
      ...(body as { view: string; skillName: string }),
    };
    fakeApi.content.skills.push(skill);
    return HttpResponse.json(skill, { status: 201 });
  }),
  admin('put', '/skills/reorder', ({ body }) => {
    const ids = (body as { ids: string[] }).ids;
    fakeApi.content.skills.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return new HttpResponse(null, { status: 204 });
  }),
  admin('patch', '/skills/:id', ({ params, body }) => {
    const skill = fakeApi.content.skills.find((s) => s.id === params.id);
    if (!skill)
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Not found.' } },
        { status: 404 },
      );
    Object.assign(skill, body);
    return HttpResponse.json(skill);
  }),
  admin('delete', '/skills/:id', ({ params }) => {
    fakeApi.content.skills = fakeApi.content.skills.filter((s) => s.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  admin('get', '/work-experience', ({ url }) =>
    HttpResponse.json({
      items: fakeApi.content.jobs.filter((job) => job.view === url.searchParams.get('view')),
    }),
  ),
  admin('post', '/work-experience', ({ body }) => {
    const input = body as Record<string, unknown> & {
      highlights?: { title: string; description: string }[];
    };
    const job = {
      ...fakeApi.content.jobs[0]!,
      ...input,
      id: id(fakeApi.content.nextId++),
      highlights: (input.highlights ?? []).map((h) => ({ id: id(fakeApi.content.nextId++), ...h })),
    } as (typeof fakeApi.content.jobs)[number];
    fakeApi.content.jobs.push(job);
    return HttpResponse.json(job, { status: 201 });
  }),
  admin('put', '/work-experience/reorder', ({ body }) => {
    const ids = (body as { ids: string[] }).ids;
    fakeApi.content.jobs.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return new HttpResponse(null, { status: 204 });
  }),
  admin('get', '/work-experience/:id', ({ params }) => {
    const job = fakeApi.content.jobs.find((j) => j.id === params.id);
    return job
      ? HttpResponse.json(job)
      : HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Not found.' } }, { status: 404 });
  }),
  admin('patch', '/work-experience/:id', ({ params, body }) => {
    const job = fakeApi.content.jobs.find((j) => j.id === params.id);
    if (!job)
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Not found.' } },
        { status: 404 },
      );
    const input = body as Record<string, unknown> & {
      highlights?: { title: string; description: string }[];
    };
    Object.assign(job, input, {
      highlights: (input.highlights ?? job.highlights).map((h) => ({
        id: id(fakeApi.content.nextId++),
        ...h,
      })),
    });
    return HttpResponse.json(job);
  }),
  admin('delete', '/work-experience/:id', ({ params }) => {
    fakeApi.content.jobs = fakeApi.content.jobs.filter((j) => j.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  admin('get', '/social-media-links', () =>
    HttpResponse.json({ items: fakeApi.content.socialLinks }),
  ),
  admin('put', '/social-media-links', ({ body }) => {
    fakeApi.content.socialLinks = (body as { links: Record<string, unknown>[] }).links.map(
      (link) => ({
        id: id(fakeApi.content.nextId++),
        ...link,
      }),
    );
    return HttpResponse.json({ items: fakeApi.content.socialLinks });
  }),
  admin('get', '/section-texts', ({ url }) =>
    HttpResponse.json({
      items: fakeApi.content.sectionTexts.filter((t) => t.view === url.searchParams.get('view')),
    }),
  ),
  admin('put', '/section-texts/:view/:sectionName', ({ params, body }) => {
    const saved = { view: params.view, sectionName: params.sectionName, ...(body as object) };
    fakeApi.content.sectionTexts = [
      ...fakeApi.content.sectionTexts.filter(
        (t) => !(t.view === params.view && t.sectionName === params.sectionName),
      ),
      saved,
    ];
    return HttpResponse.json(saved);
  }),
  ...[
    'about-terminal-commands',
    'creator-links',
    'creator-passions',
    'skill-groups',
    'dev-projects',
    'creative-works',
  ].flatMap((resource) => {
    const rows = () => fakeApi.content.lists[resource]!;
    // Like the API's `exclusiveFlag`: only one "Now singing" work.
    const keepOneNowSinging = (row: Record<string, unknown>) => {
      if (resource !== 'creative-works' || row.isNowSinging !== true) return;
      for (const other of rows()) if (other !== row) other.isNowSinging = false;
    };
    return [
      admin('get', `/${resource}`, ({ url }) => {
        const view = url.searchParams.get('view');
        return HttpResponse.json({ items: rows().filter((row) => !view || row.view === view) });
      }),
      admin('post', `/${resource}`, ({ body }) => {
        const row = { id: id(fakeApi.content.nextId++), ...(body as object) };
        rows().push(row);
        keepOneNowSinging(row);
        return HttpResponse.json(row, { status: 201 });
      }),
      admin('put', `/${resource}/reorder`, ({ body }) => {
        const ids = (body as { ids: string[] }).ids;
        rows().sort((a, b) => ids.indexOf(String(a.id)) - ids.indexOf(String(b.id)));
        return new HttpResponse(null, { status: 204 });
      }),
      admin('patch', `/${resource}/:id`, ({ params, body }) => {
        const row = rows().find((r) => r.id === params.id);
        if (!row)
          return HttpResponse.json(
            { error: { code: 'NOT_FOUND', message: 'Not found.' } },
            { status: 404 },
          );
        Object.assign(row, body);
        keepOneNowSinging(row);
        return HttpResponse.json(row);
      }),
      admin('delete', `/${resource}/:id`, ({ params }) => {
        fakeApi.content.lists[resource] = rows().filter((r) => r.id !== params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    ];
  }),
  admin('get', '/uploaded-files', ({ url }) => {
    const fileType = url.searchParams.get('fileType');
    const search = url.searchParams.get('search')?.toLowerCase();
    const limit = Number(url.searchParams.get('limit') ?? 30);
    const start = Number(url.searchParams.get('cursor') ?? 0);
    const all = fakeApi.content.files
      .filter(
        (f) =>
          f.uploadStatus === 'ready' &&
          (!fileType || f.fileType === fileType) &&
          (!search || String(f.originalFileName).toLowerCase().includes(search)),
      )
      .reverse();
    const items = all.slice(start, start + limit);
    const nextCursor = start + limit < all.length ? String(start + limit) : null;
    return HttpResponse.json({ items, nextCursor });
  }),
  admin('patch', '/uploaded-files/:id', ({ params, body }) => {
    const file = fakeApi.content.files.find((f) => f.id === params.id);
    if (!file)
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Not found.' } },
        { status: 404 },
      );
    Object.assign(file, body);
    return HttpResponse.json(file);
  }),
  admin('delete', '/uploaded-files/:id', ({ params }) => {
    const usedIn = fakeApi.content.fileUsage[params.id!] ?? [];
    if (usedIn.length > 0) {
      return HttpResponse.json(
        {
          error: {
            code: 'FILE_IN_USE',
            message: 'This file is used on the website.',
            fields: { usedIn },
          },
        },
        { status: 409 },
      );
    }
    fakeApi.content.files = fakeApi.content.files.filter((f) => f.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  admin('get', '/contact-form-messages', ({ url }) => {
    const readStatus = url.searchParams.get('readStatus');
    const limit = Number(url.searchParams.get('limit') ?? 20);
    const start = Number(url.searchParams.get('cursor') ?? 0);
    const all = [...fakeApi.content.messages]
      .filter((m) => !readStatus || m.readStatus === readStatus)
      .sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)));
    return HttpResponse.json({
      items: all.slice(start, start + limit),
      nextCursor: start + limit < all.length ? String(start + limit) : null,
    });
  }),
  admin('patch', '/contact-form-messages/:id', ({ params, body }) => {
    const message = fakeApi.content.messages.find((m) => m.id === params.id);
    if (!message)
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Message not found.' } },
        { status: 404 },
      );
    Object.assign(message, body);
    return HttpResponse.json(message);
  }),
  admin('delete', '/contact-form-messages/:id', ({ params }) => {
    fakeApi.content.messages = fakeApi.content.messages.filter((m) => m.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  admin('get', '/before-after-showcase', () => HttpResponse.json(fakeApi.content.showcase)),
  admin('put', '/before-after-showcase', ({ body }) => {
    fakeApi.content.showcase = body as Record<string, unknown>;
    return HttpResponse.json(body as Record<string, unknown>);
  }),
  admin('get', '/uploaded-files/:id', ({ params }) => {
    const file = fakeApi.content.files.find((f) => f.id === params.id);
    return file
      ? HttpResponse.json(file)
      : HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'File not found.' } },
          { status: 404 },
        );
  }),
  admin('post', '/uploaded-files', ({ body }) => {
    const input = body as { originalFileName: string; fileFormat: string; fileSizeBytes: number };
    const fileId = id(fakeApi.content.nextId++);
    fakeApi.content.files.push({
      id: fileId,
      fileType: input.fileFormat.split('/')[0],
      fileFormat: input.fileFormat,
      originalFileName: input.originalFileName,
      fileSizeBytes: input.fileSizeBytes,
      widthPx: null,
      heightPx: null,
      altText: '',
      uploadStatus: 'uploading',
      url: `http://localhost:4000/media/${fileId}`,
      createdAt: new Date().toISOString(),
    });
    return HttpResponse.json(
      {
        fileId,
        uploadUrl: `http://localhost:4000/api/admin/uploaded-files/${fileId}/content`,
        method: 'PUT',
        headers: { 'Content-Type': input.fileFormat },
      },
      { status: 201 },
    );
  }),
  admin('put', '/uploaded-files/:id/content', () => new HttpResponse(null, { status: 204 })),
  admin('post', '/uploaded-files/:id/finish', ({ params }) => {
    const file = fakeApi.content.files.find((f) => f.id === params.id)!;
    if (String(file.originalFileName).includes('fake')) {
      file.uploadStatus = 'rejected';
      return HttpResponse.json(
        {
          error: { code: 'FILE_TYPE_MISMATCH', message: 'The file is not a real image/png file.' },
        },
        { status: 422 },
      );
    }
    file.uploadStatus = 'ready';
    return HttpResponse.json(file);
  }),
  admin('post', '/publish', () => {
    fakeApi.content.latestPublish = {
      id: id(500),
      publishStatus: 'started',
      hostingBuildId: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
    };
    return HttpResponse.json({ publishId: id(500) }, { status: 202 });
  }),
  admin('get', '/publish/latest', () => {
    const run = fakeApi.content.latestPublish;
    // The fake host answers on the first poll.
    if (run && run.publishStatus === 'started') {
      run.publishStatus = 'succeeded';
      run.finishedAt = new Date().toISOString();
      fakeApi.content.lastPublishedAt = run.finishedAt as string;
    }
    return HttpResponse.json({ latest: run });
  }),
];

export const server = setupServer(...handlers);

/** Puts a ready file in the fake library and returns it. */
export function addReadyFile(
  originalFileName: string,
  fileType: 'image' | 'video' | 'audio' = 'image',
  extra: Record<string, unknown> = {},
) {
  const fileId = id(fakeApi.content.nextId++);
  const fileFormat = { image: 'image/png', video: 'video/mp4', audio: 'audio/mpeg' }[fileType];
  const file = {
    id: fileId,
    fileType,
    fileFormat,
    originalFileName,
    fileSizeBytes: 2048,
    widthPx: fileType === 'image' ? 1200 : null,
    heightPx: fileType === 'image' ? 800 : null,
    altText: '',
    uploadStatus: 'ready',
    url: `http://localhost:4000/media/${fileId}`,
    createdAt: '2026-12-01T10:00:00.000Z',
    ...extra,
  };
  fakeApi.content.files.push(file);
  return file;
}

/** Puts a contact-form message in the fake inbox and returns it. */
export function addMessage(change: Record<string, unknown> = {}) {
  const message = {
    id: id(fakeApi.content.nextId++),
    senderName: 'Priya',
    senderEmail: 'priya@example.com',
    reasonForContact: 'job_opportunity',
    interestedIn: 'developer',
    messageText: 'We are hiring a Node.js developer.\nAre you interested?',
    readStatus: 'new',
    senderBrowser: 'Firefox on Windows',
    receivedAt: '2026-12-05T09:30:00.000Z',
    ...change,
  };
  fakeApi.content.messages.push(message);
  return message;
}
