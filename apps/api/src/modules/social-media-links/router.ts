import { socialMediaLinksInputSchema } from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import {
  listSocialMediaLinks,
  replaceSocialMediaLinks,
  type SocialMediaLinksInput,
} from './service';

/** `GET /admin/social-media-links` · `PUT /admin/social-media-links { links: [...] }` */
export function socialMediaLinksRouter(db: Database): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json({ items: await listSocialMediaLinks(db) });
  });

  router.put(
    '/',
    validate({ body: socialMediaLinksInputSchema }),
    async (_req, res: Response<unknown, ValidatedInput<SocialMediaLinksInput>>) => {
      res.json({ items: await replaceSocialMediaLinks(db, res.locals.input.body) });
    },
  );

  return router;
}
