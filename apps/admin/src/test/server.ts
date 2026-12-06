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
      },
    ],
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
  content: freshContent(),
  /** Requests the app made: `METHOD /path` → body. */
  calls: [] as { method: string; path: string; body: unknown }[],
  reset() {
    this.signedIn = false;
    this.newMessages = 0;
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
  http.post('*/api/auth/sign-out', () => {
    fakeApi.signedIn = false;
    return HttpResponse.json({ success: true });
  }),

  admin('get', '/overview', () =>
    HttpResponse.json({
      numberOfSkills: fakeApi.content.skills.length,
      numberOfFiles: fakeApi.content.files.length,
      newMessages: fakeApi.newMessages,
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
  admin('delete', '/skills/:id', ({ params }) => {
    fakeApi.content.skills = fakeApi.content.skills.filter((s) => s.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  admin('get', '/work-experience', () => HttpResponse.json({ items: fakeApi.content.jobs })),
  admin('get', '/uploaded-files', ({ url }) => {
    const fileType = url.searchParams.get('fileType');
    const items = fakeApi.content.files
      .filter((f) => f.uploadStatus === 'ready' && (!fileType || f.fileType === fileType))
      .reverse();
    return HttpResponse.json({ items, nextCursor: null });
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
