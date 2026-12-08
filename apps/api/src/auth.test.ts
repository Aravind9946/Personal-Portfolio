import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createOrUpdateAdmin } from './admin-account';
import { adminUsers, loginPasswords, loginSessions } from './db/schema';
import { createTestApp, randomTestPassword, testAdminOrigin } from './test/app';
import { truncateAllTables } from './test/database';

const email = 'admin@example.com';
let password: string;
let ctx: ReturnType<typeof createTestApp>;

beforeEach(async () => {
  ctx = createTestApp();
  await truncateAllTables(ctx.db);
  password = randomTestPassword();
  await createOrUpdateAdmin(ctx.auth, { email, password, name: 'Aravind' });
});
afterEach(() => ctx.close());

const signIn = (body: Record<string, unknown>) =>
  request(ctx.app).post('/api/auth/sign-in/email').set('Origin', testAdminOrigin).send(body);

/** The session cookie from a sign-in response, ready for a `Cookie` header. */
const cookieFrom = (res: request.Response) =>
  ([] as string[])
    .concat(res.headers['set-cookie'] ?? [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ');

describe('create-admin', () => {
  it('stores the admin in the plain-English login tables, password hashed', async () => {
    const [user] = await ctx.db.select().from(adminUsers);
    expect(user).toMatchObject({ adminEmail: email, adminName: 'Aravind', isEmailVerified: true });

    const [login] = await ctx.db.select().from(loginPasswords);
    expect(login).toMatchObject({ adminUserId: user!.id, loginMethod: 'credential' });
    expect(login!.passwordHash).toBeTruthy();
    expect(login!.passwordHash).not.toContain(password);
  });

  it('resets the password for the same email and signs out every browser', async () => {
    expect(cookieFrom(await signIn({ email, password }))).not.toBe('');
    const newPassword = randomTestPassword();

    const result = await createOrUpdateAdmin(ctx.auth, { email, password: newPassword, name: 'A' });

    expect(result).toBe('password_updated');
    expect(await ctx.db.$count(loginSessions)).toBe(0);
    expect((await signIn({ email, password })).status).toBe(401);
    expect((await signIn({ email, password: newPassword })).status).toBe(200);
  });

  it('refuses a second admin and short passwords', async () => {
    await expect(
      createOrUpdateAdmin(ctx.auth, {
        email: 'other@example.com',
        password: randomTestPassword(),
        name: 'X',
      }),
    ).rejects.toThrow(/single admin/);
    await expect(
      createOrUpdateAdmin(ctx.auth, { email, password: 'short', name: 'X' }),
    ).rejects.toThrow(/12/);
    expect(await ctx.db.$count(adminUsers)).toBe(1);
  });
});

describe('sign-in', () => {
  it('signs in with the right password and sets an HttpOnly, SameSite=Lax cookie', async () => {
    const res = await signIn({ email, password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(email);
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(await ctx.db.$count(loginSessions)).toBe(1);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await signIn({ email, password: randomTestPassword() });
    expect(res.status).toBe(401);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('rejects requests from an origin that is not trusted', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/sign-in/email')
      .set('Origin', 'https://evil.example')
      .send({ email, password });
    expect(res.status).toBe(403);
  });

  it('blocks the 6th attempt from one IP with 429', async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await signIn({ email: `nobody${attempt}@example.com`, password: 'x' });
      expect(res.status, `attempt ${attempt}`).not.toBe(429);
    }
    const sixth = await signIn({ email, password });
    expect(sixth.status).toBe(429);
    expect(sixth.body).toEqual({
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many sign-in attempts. Try again in 15 minutes.',
      },
    });
  });

  it('blocks the 6th attempt for one email, whatever the IP or letter case', async () => {
    // Calls Better Auth directly: there is no IP here, so only the per-email limit applies.
    const tryOnce = () =>
      ctx.auth.api.signInEmail({
        body: { email: email.toUpperCase(), password: 'wrong-password' },
        asResponse: true,
      });
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect((await tryOnce()).status).toBe(401);
    }
    await expect(tryOnce()).rejects.toMatchObject({ statusCode: 429 });
  });
});

describe('sign-up', () => {
  it('is closed (404) and creates no user', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/sign-up/email')
      .set('Origin', testAdminOrigin)
      .send({ email: 'new@example.com', password: randomTestPassword(), name: 'New' });

    expect(res.status).toBe(404);
    expect(await ctx.db.$count(adminUsers)).toBe(1);
  });

  it('is also refused by Better Auth itself if the route block is bypassed', async () => {
    await expect(
      ctx.auth.api.signUpEmail({
        body: { email: 'new@example.com', password: randomTestPassword(), name: 'New' },
      }),
    ).rejects.toThrow();
    expect(await ctx.db.$count(adminUsers)).toBe(1);
  });
});

describe('requireAdmin', () => {
  it('returns 401 without a session and 200 with one', async () => {
    const anonymous = await request(ctx.app).get('/api/admin/me');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Sign in to continue.' },
    });

    const cookie = cookieFrom(await signIn({ email, password }));
    const signedIn = await request(ctx.app).get('/api/admin/me').set('Cookie', cookie);
    expect(signedIn.status).toBe(200);
    expect(signedIn.body.admin).toMatchObject({ email, name: 'Aravind' });
  });

  it('returns 401 after sign-out', async () => {
    const cookie = cookieFrom(await signIn({ email, password }));
    const out = await request(ctx.app)
      .post('/api/auth/sign-out')
      .set('Origin', testAdminOrigin)
      .set('Cookie', cookie);
    expect(out.status).toBe(200);

    const after = await request(ctx.app).get('/api/admin/me').set('Cookie', cookie);
    expect(after.status).toBe(401);
  });
});

describe('change password (Settings)', () => {
  const changePassword = (cookie: string, body: Record<string, unknown>) =>
    request(ctx.app)
      .post('/api/auth/change-password')
      .set('Origin', testAdminOrigin)
      .set('Cookie', cookie)
      .send(body);

  it('needs the current password', async () => {
    const cookie = cookieFrom(await signIn({ email, password }));
    const res = await changePassword(cookie, {
      currentPassword: `${password}-wrong`,
      newPassword: randomTestPassword(),
    });
    expect(res.status).toBe(400);
    expect((await signIn({ email, password })).status).toBe(200);
  });

  it('refuses a new password under 12 characters', async () => {
    const cookie = cookieFrom(await signIn({ email, password }));
    const res = await changePassword(cookie, { currentPassword: password, newPassword: 'short-1' });
    expect(res.status).toBe(400);
  });

  it('changes it and can sign out every other browser', async () => {
    const other = cookieFrom(await signIn({ email, password }));
    const here = cookieFrom(await signIn({ email, password }));
    const newPassword = randomTestPassword();

    const res = await changePassword(here, {
      currentPassword: password,
      newPassword,
      revokeOtherSessions: true,
    });
    expect(res.status).toBe(200);

    expect((await signIn({ email, password })).status).toBe(401);
    expect((await signIn({ email, password: newPassword })).status).toBe(200);
    const otherBrowser = await request(ctx.app).get('/api/admin/me').set('Cookie', other);
    expect(otherBrowser.status).toBe(401);
    // Better Auth gives this browser a fresh session cookie.
    const fresh = cookieFrom(res);
    const thisBrowser = await request(ctx.app)
      .get('/api/admin/me')
      .set('Cookie', fresh || here);
    expect(thisBrowser.status).toBe(200);
  });

  it('is limited to 5 tries per 15 minutes per IP', async () => {
    const cookie = cookieFrom(await signIn({ email, password }));
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await changePassword(cookie, {
        currentPassword: 'wrong-guess',
        newPassword: randomTestPassword(),
      });
    }
    const blocked = await changePassword(cookie, {
      currentPassword: password,
      newPassword: randomTestPassword(),
    });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.message).toBe('Too many password attempts. Try again in 15 minutes.');
  });
});

describe('sign out everywhere else (Settings)', () => {
  it('ends the other sessions and keeps this one', async () => {
    const other = cookieFrom(await signIn({ email, password }));
    const here = cookieFrom(await signIn({ email, password }));
    const res = await request(ctx.app)
      .post('/api/auth/revoke-other-sessions')
      .set('Origin', testAdminOrigin)
      .set('Cookie', here)
      .send({});
    expect(res.status).toBe(200);
    expect((await request(ctx.app).get('/api/admin/me').set('Cookie', other)).status).toBe(401);
    expect((await request(ctx.app).get('/api/admin/me').set('Cookie', here)).status).toBe(200);
  });
});
