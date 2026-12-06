import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

/** Fake API state for one test. */
export const fakeApi = {
  signedIn: false,
  newMessages: 0,
  admin: {
    id: '6f1f3c39-5c52-4b0b-9a43-1f0a8f3c2a11',
    name: 'Aravind',
    email: 'admin@example.com',
  },
  reset() {
    this.signedIn = false;
    this.newMessages = 0;
  },
};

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
  http.get('*/api/admin/overview', () =>
    fakeApi.signedIn
      ? HttpResponse.json({
          numberOfSkills: 14,
          numberOfFiles: 5,
          newMessages: fakeApi.newMessages,
          lastPublishedAt: null,
        })
      : HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Sign in to continue.' } },
          { status: 401 },
        ),
  ),
];

export const server = setupServer(...handlers);
