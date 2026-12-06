import {
  type ContactForm,
  contactFormSchema,
  type ContactResponse,
  type PublicContent,
} from '@portfolio/shared';
import { Router, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Database } from '../../db/client';
import { errorBody } from '../../middleware/errors';
import { type ValidatedInput, validate } from '../../middleware/validate';
import { saveContactMessage } from './contact-service';
import { getPublicContent } from './content-service';

export interface PublicRouterOptions {
  db: Database;
  mediaPublicBaseUrl: string;
  ipHashKey: string;
}

/** Contact form: 5 per hour per IP (docs/PLAN.md §10). */
function contactLimiter() {
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res
        .status(429)
        .json(
          errorBody('TOO_MANY_REQUESTS', 'Too many messages from you. Please try again later.'),
        );
    },
  });
}

/** `/api/public/*`: no login needed. */
export function publicRouter({ db, mediaPublicBaseUrl, ipHashKey }: PublicRouterOptions): Router {
  const router = Router();

  router.get('/content', async (_req, res: Response<PublicContent>) => {
    const content = await getPublicContent(db, { mediaPublicBaseUrl });
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json(content);
  });

  router.post(
    '/contact',
    contactLimiter(),
    validate({ body: contactFormSchema }),
    async (req, res: Response<ContactResponse, ValidatedInput<ContactForm>>) => {
      await saveContactMessage(
        db,
        res.locals.input.body,
        { ip: req.ip, userAgent: req.get('user-agent') },
        ipHashKey,
      );
      res.status(201).json({ ok: true });
    },
  );

  return router;
}
