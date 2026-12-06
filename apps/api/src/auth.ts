import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import type { Database } from './db/client';
import { adminUsers, loginPasswords, loginSessions, verificationCodes } from './db/schema';
import { createAttemptCounter, loginLimit } from './middleware/rate-limits';

export interface AuthOptions {
  db: Database;
  /** BETTER_AUTH_SECRET */
  secret: string;
  /** BETTER_AUTH_URL */
  baseURL: string;
  /** Origins allowed to send sign-in requests (the admin app). */
  trustedOrigins: string[];
}

/**
 * Better Auth: email + password for the single admin. Sign-up is disabled; the admin is made by
 * `pnpm --filter api create-admin`. Tables and columns are renamed to the plain-English names
 * in src/db/schema/admin-login.ts.
 */
export function createAuth({ db, secret, baseURL, trustedOrigins }: AuthOptions) {
  // Failed sign-ins per email address (the per-IP limit is in app.ts).
  const signInAttemptsPerEmail = createAttemptCounter(loginLimit);

  return betterAuth({
    appName: 'ARAVIND Studio',
    secret,
    baseURL,
    basePath: '/api/auth',
    trustedOrigins,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        admin_users: adminUsers,
        login_sessions: loginSessions,
        login_passwords: loginPasswords,
        verification_codes: verificationCodes,
      },
    }),
    advanced: {
      database: { generateId: 'uuid' },
      // Always check the Origin header (Better Auth skips it under test by default),
      // so tests exercise the same CSRF protection as production.
      disableOriginCheck: false,
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      revokeSessionsOnPasswordReset: true,
    },
    user: {
      modelName: 'admin_users',
      fields: {
        name: 'adminName',
        email: 'adminEmail',
        emailVerified: 'isEmailVerified',
        image: 'profilePictureUrl',
      },
    },
    session: {
      modelName: 'login_sessions',
      fields: {
        userId: 'adminUserId',
        token: 'sessionToken',
        userAgent: 'browserUserAgent',
      },
    },
    account: {
      modelName: 'login_passwords',
      fields: {
        userId: 'adminUserId',
        providerId: 'loginMethod',
        accountId: 'providerAccountId',
        password: 'passwordHash',
        scope: 'grantedScopes',
      },
    },
    verification: {
      modelName: 'verification_codes',
      fields: { identifier: 'lookupKey', value: 'codeValue' },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== '/sign-in/email') return;
        const body: unknown = ctx.body;
        const email =
          typeof body === 'object' && body !== null && 'email' in body
            ? String(body.email).trim().toLowerCase()
            : '';
        if (!signInAttemptsPerEmail.tryAttempt(email)) {
          throw new APIError('TOO_MANY_REQUESTS', {
            message: 'Too many sign-in attempts. Try again in 15 minutes.',
          });
        }
      }),
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
