import { rateLimit } from 'express-rate-limit';
import { errorBody } from './errors';

/** Sign-in: 5 attempts per 15 minutes, per IP and per email (docs/PLAN.md §10). */
export const loginLimit = { windowMs: 15 * 60 * 1000, limit: 5 } as const;

/**
 * Per-IP limiter for the routes that check the password (`POST /api/auth/sign-in/email`,
 * `POST /api/auth/change-password`). A new store per app instance and route.
 */
export function signInLimiter(message = 'Too many sign-in attempts. Try again in 15 minutes.') {
  return rateLimit({
    ...loginLimit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json(errorBody('TOO_MANY_REQUESTS', message));
    },
  });
}

/**
 * Fixed-window counter keyed by any string (used for per-email sign-in limits, where the key
 * is only known after the body is read). In memory: fine for the single API instance.
 */
export function createAttemptCounter({ windowMs, limit }: { windowMs: number; limit: number }) {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return {
    /** Records an attempt; returns false once the key is over the limit. */
    tryAttempt(key: string, now = Date.now()): boolean {
      for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
      const current = windows.get(key) ?? { count: 0, resetAt: now + windowMs };
      current.count += 1;
      windows.set(key, current);
      return current.count <= limit;
    },
  };
}
