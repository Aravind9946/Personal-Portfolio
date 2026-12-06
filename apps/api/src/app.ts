import { type HealthResponse } from '@portfolio/shared';
import { toNodeHandler } from 'better-auth/node';
import express, { type Express } from 'express';
import type { Auth } from './auth';
import { errorBody } from './middleware/errors';
import { type AdminLocals, requireAdmin } from './middleware/require-admin';
import { signInLimiter } from './middleware/rate-limits';

export interface AppOptions {
  auth: Auth;
}

/** Builds the Express app. Kept separate from `index.ts` so tests can use it without opening a port. */
export function createApp({ auth }: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    const body: HealthResponse = { ok: true };
    res.json(body);
  });

  // --- Login (Better Auth) ---------------------------------------------------------------------
  // Sign-up is closed: the single admin is created by the create-admin script.
  app.all('/api/auth/sign-up/*path', (_req, res) => {
    res.status(404).json(errorBody('NOT_FOUND', 'Not found.'));
  });
  app.post('/api/auth/sign-in/email', signInLimiter());
  // Better Auth reads the raw request body itself, so no express.json() before this line.
  app.all('/api/auth/*path', toNodeHandler(auth));

  // --- Admin (signed-in only) ------------------------------------------------------------------
  const admin = express.Router();
  admin.use(requireAdmin(auth));
  admin.get('/me', (_req, res: express.Response<unknown, AdminLocals>) => {
    res.json({ admin: res.locals.admin });
  });
  app.use('/api/admin', admin);

  return app;
}
