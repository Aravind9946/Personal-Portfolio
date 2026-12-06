import { type Response, Router } from 'express';
import type { PgTable } from 'drizzle-orm/pg-core';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import { getSingleRow, saveSingleRow } from './service';

/** `GET /` → the row or null · `PUT /` → save the whole row. */
export function singleRowRouter(db: Database, table: PgTable, inputSchema: z.ZodType): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await getSingleRow(db, table));
  });

  router.put(
    '/',
    validate({ body: inputSchema }),
    async (_req, res: Response<unknown, ValidatedInput<Record<string, unknown>>>) => {
      res.json(await saveSingleRow(db, table, res.locals.input.body));
    },
  );

  return router;
}
