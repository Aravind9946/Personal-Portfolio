import {
  idParamsSchema,
  reorderSchema,
  viewQuerySchema,
  workExperienceInputSchema,
  workExperienceUpdateSchema,
} from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import { deleteRow, reorderRows } from '../ordered-list/service';
import {
  createWorkExperience,
  getWorkExperience,
  listWorkExperience,
  updateWorkExperience,
  type WorkExperienceInput,
  workExperienceResource,
} from './service';

type Locals<B = unknown, Q = unknown, P = unknown> = Response<unknown, ValidatedInput<B, Q, P>>;
type Id = z.output<typeof idParamsSchema>;

/** `/admin/work-experience`: list (?view=), create, read, update, delete, reorder. */
export function workExperienceRouter(db: Database): Router {
  const router = Router();

  router.get(
    '/',
    validate({ query: viewQuerySchema }),
    async (_req, res: Locals<unknown, z.output<typeof viewQuerySchema>>) => {
      res.json({ items: await listWorkExperience(db, res.locals.input.query.view) });
    },
  );

  router.post(
    '/',
    validate({ body: workExperienceInputSchema }),
    async (_req, res: Locals<WorkExperienceInput>) => {
      res.status(201).json(await createWorkExperience(db, res.locals.input.body));
    },
  );

  router.put(
    '/reorder',
    validate({ body: reorderSchema }),
    async (_req, res: Locals<z.output<typeof reorderSchema>>) => {
      await reorderRows(db, workExperienceResource, res.locals.input.body.ids);
      res.status(204).end();
    },
  );

  router.get(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      res.json(await getWorkExperience(db, res.locals.input.params.id));
    },
  );

  router.patch(
    '/:id',
    validate({ body: workExperienceUpdateSchema, params: idParamsSchema }),
    async (_req, res: Locals<Partial<WorkExperienceInput>, unknown, Id>) => {
      const { body, params } = res.locals.input;
      res.json(await updateWorkExperience(db, params.id, body));
    },
  );

  router.delete(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      await deleteRow(db, workExperienceResource, res.locals.input.params.id);
      res.status(204).end();
    },
  );

  return router;
}
