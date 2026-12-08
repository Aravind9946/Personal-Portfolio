import { type HealthResponse } from '@portfolio/shared';
import { toNodeHandler } from 'better-auth/node';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Auth } from './auth';
import type { Database } from './db/client';
import { type Logger, requestLogger } from './logger';
import { errorHandler, notFound } from './middleware/errors';
import { signInLimiter } from './middleware/rate-limits';
import { corsAllowlist, globalRateLimit, noIndex, requireJsonBody } from './middleware/security';
import { adminRouter } from './modules/admin/router';
import type { DeployHook } from './modules/publish/deploy-hook';
import { publicRouter } from './modules/public/router';
import { isLocalDriver, type StorageDriver } from './storage/driver';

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
  /** Where uploaded files are kept (local folder or Cloudflare R2). */
  storage: StorageDriver;
  /** Rebuilds the public site (from DEPLOY_HOOK_URL); without it, Publish answers 503. */
  deployHook?: DeployHook;
  /** Key for hashing contact-form IPs (IP_HASH_SALT, else the auth secret). */
  ipHashKey: string;
}

/**
 * Builds the Express app. Kept separate from `index.ts` so tests can use it without opening a port.
 * Order matters: logging → security headers → origin allowlist → rate limit → login → JSON body →
 * public and admin routes → 404 → error handler.
 */
export function createApp(options: AppOptions): Express {
  const { db, auth, logger, corsOrigins, trustProxyHops, mediaPublicBaseUrl, ipHashKey, storage } =
    options;
  const app = express();
  app.disable('x-powered-by');
  // Needed for correct client IPs (rate limits) behind a hosting proxy.
  app.set('trust proxy', trustProxyHops);

  app.use(requestLogger(logger));
  app.use(helmet());
  app.use(noIndex);
  app.use(corsAllowlist(corsOrigins));
  // Local storage only: serve uploaded files the way R2 would (before the rate limit, like a CDN).
  if (isLocalDriver(storage)) app.use('/media', serveMedia(storage.mediaFolder));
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
  // A stolen session must not be able to guess the current password either.
  app.post(
    '/api/auth/change-password',
    signInLimiter('Too many password attempts. Try again in 15 minutes.'),
  );
  // Better Auth reads the raw request body itself, so express.json() comes after this line.
  app.all('/api/auth/*path', toNodeHandler(auth));

  app.use(express.json({ limit: '100kb' }));

  // --- Public (no login) -----------------------------------------------------------------------
  app.use('/api/public', publicRouter({ db, mediaPublicBaseUrl, ipHashKey }));

  // --- Admin (signed-in only) ------------------------------------------------------------------
  app.use('/api/admin', adminRouter(db, auth, { storage, mediaPublicBaseUrl }, options.deployHook));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

/** Static file serving for local uploads: never sniffed as HTML, embeddable by the site. */
function serveMedia(folder: string) {
  return express.static(folder, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  });
}
