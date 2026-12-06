import type { LatestPublishResponse, PublishStartedResponse } from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { Database } from '../../db/client';
import type { AdminLocals } from '../../middleware/require-admin';
import type { DeployHook } from './deploy-hook';
import { getLatestPublish, startPublish } from './service';

/** `/admin/publish`: "Publish changes" rebuilds the public site (docs/PLAN.md §2, §5). */
export function publishRouter(db: Database, deployHook: DeployHook | undefined): Router {
  const router = Router();

  router.post('/', async (_req, res: Response<PublishStartedResponse, AdminLocals>) => {
    // The host answers in the background; the admin polls GET /latest for the outcome.
    const { publishId } = await startPublish(db, deployHook, res.locals.admin.id);
    res.status(202).json({ publishId });
  });

  router.get('/latest', async (_req, res: Response<LatestPublishResponse>) => {
    res.json({ latest: await getLatestPublish(db) });
  });

  return router;
}
