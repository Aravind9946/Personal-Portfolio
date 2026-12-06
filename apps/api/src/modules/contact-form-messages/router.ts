import {
  contactMessagesQuerySchema,
  contactMessageUpdateSchema,
  idParamsSchema,
} from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import { deleteMessage, getMessage, listMessages, setMessageReadStatus } from './service';

type Locals<B = unknown, Q = unknown, P = unknown> = Response<unknown, ValidatedInput<B, Q, P>>;
type Id = z.output<typeof idParamsSchema>;

/** `/admin/contact-form-messages`: list (?readStatus=&cursor=&limit=), read, mark, delete. */
export function contactFormMessagesRouter(db: Database): Router {
  const router = Router();

  router.get(
    '/',
    validate({ query: contactMessagesQuerySchema }),
    async (_req, res: Locals<unknown, z.output<typeof contactMessagesQuerySchema>>) => {
      res.json(await listMessages(db, res.locals.input.query));
    },
  );

  router.get(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      res.json(await getMessage(db, res.locals.input.params.id));
    },
  );

  router.patch(
    '/:id',
    validate({ body: contactMessageUpdateSchema, params: idParamsSchema }),
    async (_req, res: Locals<z.output<typeof contactMessageUpdateSchema>, unknown, Id>) => {
      const { body, params } = res.locals.input;
      res.json(await setMessageReadStatus(db, params.id, body.readStatus));
    },
  );

  router.delete(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      await deleteMessage(db, res.locals.input.params.id);
      res.status(204).end();
    },
  );

  return router;
}
