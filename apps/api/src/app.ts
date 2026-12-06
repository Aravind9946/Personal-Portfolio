import { type HealthResponse } from '@portfolio/shared';
import { toNodeHandler } from 'better-auth/node';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Auth } from './auth';
import type { Database } from './db/client';
import { type Logger, requestLogger } from './logger';
import { errorHandler, notFound } from './middleware/errors';
import { signInLimiter } from './middleware/rate-limits';
import { type AdminLocals, requireAdmin } from './middleware/require-admin';
import { corsAllowlist, globalRateLimit, noIndex, requireJsonBody } from './middleware/security';
import { publicRouter } from './modules/public/router';

export interface AppOptions {
  db: Database;
  auth: Auth;
  logger: Logger;
  /** CORS_ORIGINS: browser origins allowed to call the API. */
  corsOrigins: string[];
  /** TRUST_PROXY: how many proxies sit in front of the API (0 locally, 1 on Render/Railway). */
  trustProxyHops: number;
  /** MEDIA_PUBLIC_BASE_URL: where uploaded files are served from. */
  mediaPublicBaseUrl: string;
  /** Key for hashing contact-form IPs (IP_HASH_SALT, else the auth secret). */
  ipHashKey: string;
}

/**
 * Builds the Express app. Kept separate from `index.ts` so tests can use it without opening a port.
 * Order matters: logging → security headers → origin allowlist → rate limit → login → JSON body →
 * admin routes → 404 → error handler.
 */
export function createApp(options: AppOptions): Express {
  const { db, auth, logger, corsOrigins, trustProxyHops, mediaPublicBaseUrl, ipHashKey } = options;
  const app = express();
  app.disable('x-powered-by');
  // Needed for correct client IPs (rate limits) behind a hosting proxy.
  app.set('trust proxy', trustProxyHops);

  app.use(requestLogger(logger));
  app.use(helmet());
  app.use(noIndex);
  app.use(corsAllowlist(corsOrigins));
  app.use(globalRateLimit());
  app.use(requireJsonBody);

  app.get('/api/health', (_req, res) => {
    const body: HealthResponse = { ok: true };
    res.json(body);
  });

  // --- Login (Better Auth) ---------------------------------------------------------------------
  // Sign-up is closed: the single admin is created by the create-admin script.
  app.all('/api/auth/sign-up/*path', notFound);
  app.post('/api/auth/sign-in/email', signInLimiter());
  // Better Auth reads the raw request body itself, so express.json() comes after this line.
  app.all('/api/auth/*path', toNodeHandler(auth));

  app.use(express.json({ limit: '100kb' }));

  // --- Public (no login) -----------------------------------------------------------------------
  app.use('/api/public', publicRouter({ db, mediaPublicBaseUrl, ipHashKey }));

  // --- Admin (signed-in only) ------------------------------------------------------------------
  const admin = express.Router();
  admin.use(requireAdmin(auth));
  admin.get('/me', (_req, res: express.Response<unknown, AdminLocals>) => {
    res.json({ admin: res.locals.admin });
  });
  app.use('/api/admin', admin);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
