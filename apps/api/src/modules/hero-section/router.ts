import { heroSectionInputSchema, viewParamsSchema } from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import { getHeroSection, type HeroSectionInput, saveHeroSection } from './service';

type ViewParams = z.output<typeof viewParamsSchema>;

/** `GET /admin/hero-section/:view` · `PUT /admin/hero-section/:view` */
export function heroSectionRouter(db: Database): Router {
  const router = Router();

  router.get(
    '/:view',
    validate({ params: viewParamsSchema }),
    async (_req, res: Response<unknown, ValidatedInput<unknown, unknown, ViewParams>>) => {
      res.json(await getHeroSection(db, res.locals.input.params.view));
    },
  );

  router.put(
    '/:view',
    validate({ body: heroSectionInputSchema, params: viewParamsSchema }),
    async (_req, res: Response<unknown, ValidatedInput<HeroSectionInput, unknown, ViewParams>>) => {
      const { body, params } = res.locals.input;
      res.json(await saveHeroSection(db, params.view, body));
    },
  );

  return router;
}
