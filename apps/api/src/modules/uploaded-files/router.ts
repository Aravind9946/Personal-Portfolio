import {
  idParamsSchema,
  startUploadSchema,
  uploadedFilesQuerySchema,
  uploadedFileUpdateSchema,
} from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { type ValidatedInput, validate } from '../../middleware/validate';
import { isLocalDriver } from '../../storage/driver';
import {
  deleteFile,
  finishUpload,
  getFile,
  listFiles,
  type MediaOptions,
  receiveLocalContent,
  setAltText,
  startUpload,
} from './service';

type Locals<B = unknown, Q = unknown, P = unknown> = Response<unknown, ValidatedInput<B, Q, P>>;
type Id = z.output<typeof idParamsSchema>;

/**
 * `/admin/uploaded-files`: the media library (docs/PLAN.md §7).
 * Upload = POST (get an upload URL) → PUT the bytes there → POST `/:id/finish` (type + size check).
 */
export function uploadedFilesRouter(db: Database, options: MediaOptions): Router {
  const router = Router();

  router.get(
    '/',
    validate({ query: uploadedFilesQuerySchema }),
    async (_req, res: Locals<unknown, z.output<typeof uploadedFilesQuerySchema>>) => {
      res.json(await listFiles(db, options, res.locals.input.query));
    },
  );

  router.post(
    '/',
    validate({ body: startUploadSchema }),
    async (_req, res: Locals<z.output<typeof startUploadSchema>>) => {
      res.status(201).json(await startUpload(db, options, res.locals.input.body));
    },
  );

  const { storage } = options;
  if (isLocalDriver(storage)) {
    router.put(
      '/:id/content',
      validate({ params: idParamsSchema }),
      async (req, res: Locals<unknown, unknown, Id>) => {
        const id = res.locals.input.params.id;
        await receiveLocalContent(db, storage, id, req, req.headers['content-type']);
        res.status(204).end();
      },
    );
  }

  router.post(
    '/:id/finish',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      res.json(await finishUpload(db, options, res.locals.input.params.id));
    },
  );

  router.get(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      res.json(await getFile(db, options, res.locals.input.params.id));
    },
  );

  router.patch(
    '/:id',
    validate({ body: uploadedFileUpdateSchema, params: idParamsSchema }),
    async (_req, res: Locals<z.output<typeof uploadedFileUpdateSchema>, unknown, Id>) => {
      const { body, params } = res.locals.input;
      res.json(await setAltText(db, options, params.id, body.altText));
    },
  );

  router.delete(
    '/:id',
    validate({ params: idParamsSchema }),
    async (_req, res: Locals<unknown, unknown, Id>) => {
      await deleteFile(db, options, res.locals.input.params.id);
      res.status(204).end();
    },
  );

  return router;
}
