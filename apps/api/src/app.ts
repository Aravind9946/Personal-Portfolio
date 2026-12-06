import { type HealthResponse } from '@portfolio/shared';
import express, { type Express } from 'express';

/** Builds the Express app. Kept separate from `index.ts` so tests can use it without opening a port. */
export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    const body: HealthResponse = { ok: true };
    res.json(body);
  });

  return app;
}
