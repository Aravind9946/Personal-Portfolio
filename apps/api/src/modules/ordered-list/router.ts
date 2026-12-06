import { idParamsSchema, reorderSchema, viewQuerySchema } from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import {
  createRow,
  deleteRow,
  getRow,
  listRows,
  type OrderedListResource,
  reorderRows,
  updateRow,
} from './service';

type Locals<B = unknown, Q = unknown, P = unknown> = Response<unknown, ValidatedInput<B, Q, P>>;
type Id = z.output<typeof idParamsSchema>;

/**
 * Standard routes for an ordered list (docs/PLAN.md §5):
 * GET / (?view=) · POST / · PUT /reorder { ids } · GET /:id · PATCH /:id · DELETE /:id
 */
export function orderedListRouter<C extends z.ZodType, U extends z.ZodType>(
  db: Database,
  resource: OrderedListResource,
  schemas: { create: C; update: U },
): Router {
  const router = Router();

  router.get(
    '/',
    validate({ query: viewQuerySchema }),
    async (_req, res: Locals<unknown, z.output<typeof viewQuerySchema>>) => {
      res.json({ items: await listRows(db, resource, res.locals.input.query.view) });
    },
  );

  router.post('/', validate({ body: schemas.create }), async (_req, res: Locals) => {
    const body = res.locals.input.body as Record<string, unknown>;
    res.status(201).json(await createRow(db, resource, body));
  });

  router.put(
    '/reorder',
    validate({ body: reorderSchema }),
    async (_req, res: Locals<z.output<typeof reorderSchema>>) => {
      await reorderRows(db, resource, res.locals.input.body.ids);
      res.status(204).end();
    },
  );

  router.get(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      res.json(await getRow(db, resource, res.locals.input.params.id));
    },
  );

  router.patch(
    '/:id',
    validate({ body: schemas.update, params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      const body = res.locals.input.body as Record<string, unknown>;
      res.json(await updateRow(db, resource, res.locals.input.params.id, body));
    },
  );

  router.delete(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      await deleteRow(db, resource, res.locals.input.params.id);
      res.status(204).end();
    },
  );

  return router;
}
