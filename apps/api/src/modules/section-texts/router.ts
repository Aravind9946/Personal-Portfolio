import {
  sectionTextInputSchema,
  sectionTextParamsSchema,
  viewQuerySchema,
} from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import { listSectionTexts, saveSectionText, type SectionTextInput } from './service';

/** `GET /admin/section-texts?view=` · `PUT /admin/section-texts/:view/:sectionName` */
export function sectionTextsRouter(db: Database): Router {
  const router = Router();

  router.get(
    '/',
    validate({ query: viewQuerySchema }),
    async (
      _req,
      res: Response<unknown, ValidatedInput<unknown, z.output<typeof viewQuerySchema>>>,
    ) => {
      res.json({ items: await listSectionTexts(db, res.locals.input.query.view) });
    },
  );

  router.put(
    '/:view/:sectionName',
    validate({ body: sectionTextInputSchema, params: sectionTextParamsSchema }),
    async (
      _req,
      res: Response<
        unknown,
        ValidatedInput<SectionTextInput, unknown, z.output<typeof sectionTextParamsSchema>>
      >,
    ) => {
      const { body, params } = res.locals.input;
      res.json(await saveSectionText(db, params.view, params.sectionName, body));
    },
  );

  return router;
}
