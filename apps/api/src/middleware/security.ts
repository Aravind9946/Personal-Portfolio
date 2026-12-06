import cors from 'cors';
import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { errorBody, HttpError } from './errors';

/**
 * Only the listed origins (CORS_ORIGINS: the admin and the site) may call the API from a browser.
 * Requests without an Origin header (curl, server-side builds, same-origin GETs) are allowed;
 * a browser request from any other origin is refused with 403 instead of being half-served.
 */
export function corsAllowlist(allowedOrigins: string[]): RequestHandler[] {
  const allowed = new Set(allowedOrigins);
  const refuseOthers: RequestHandler = (req, _res, next) => {
    const origin = req.headers.origin;
    if (origin && !allowed.has(origin)) {
      next(new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed.'));
      return;
    }
    next();
  };
  return [
    refuseOthers,
    cors({
      origin: [...allowed],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    }),
  ];
}

/** Every request: 300 per 15 minutes per IP (docs/PLAN.md §10). The health check is exempt. */
export function globalRateLimit(): RequestHandler {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: (req) => req.path === '/api/health',
    handler: (_req, res) => {
      res.status(429).json(errorBody('TOO_MANY_REQUESTS', 'Too many requests. Try again later.'));
    },
  });
}

const localUploadPath = /^\/api\/admin\/uploaded-files\/[^/]+\/content$/;

/**
 * Changes must be sent as JSON (part of the CSRF defence: a plain HTML form can't send it).
 * Applies to POST / PUT / PATCH / DELETE that carry a body.
 */
export const requireJsonBody: RequestHandler = (req, _res, next) => {
  // The one exception: the file bytes of a local upload (checked again on finish).
  if (req.method === 'PUT' && localUploadPath.test(req.path)) {
    next();
    return;
  }
  const changes = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  const hasBody =
    Number(req.headers['content-length'] ?? 0) > 0 || 'transfer-encoding' in req.headers;
  if (changes && hasBody && !req.is('application/json')) {
    next(new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send the request body as JSON.'));
    return;
  }
  next();
};

/** The API is never meant to appear in search results. */
export const noIndex: RequestHandler = (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
};
