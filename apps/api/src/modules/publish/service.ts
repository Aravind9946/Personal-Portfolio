import type { PublishRun } from '@portfolio/shared';
import { and, desc, eq, gt } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { publishHistory } from '../../db/schema';
import { HttpError } from '../../middleware/errors';
import type { DeployHook } from './deploy-hook';

/** A run still "started" after this long is treated as abandoned (the hook times out long before). */
const staleAfterMs = 2 * 60 * 1000;

type Row = typeof publishHistory.$inferSelect;

function toRun(row: Row): PublishRun {
  return {
    id: row.id,
    publishStatus: row.publishStatus,
    hostingBuildId: row.hostingBuildId,
    startedAt: row.startedAt.toISOString(),
    finishedAt: row.finishedAt?.toISOString() ?? null,
  };
}

/**
 * Records a new run and calls the deploy hook. Returns at once with the run id; `finished` settles
 * when the host has answered and the run is marked succeeded or failed (it never rejects).
 */
export async function startPublish(
  db: Database,
  deployHook: DeployHook | undefined,
  adminUserId: string,
  now = new Date(),
): Promise<{ publishId: string; finished: Promise<void> }> {
  if (!deployHook) {
    throw new HttpError(
      503,
      'PUBLISH_NOT_SET_UP',
      'Publishing is not set up yet: set DEPLOY_HOOK_URL on the API.',
    );
  }
  const [running] = await db
    .select({ id: publishHistory.id })
    .from(publishHistory)
    .where(
      and(
        eq(publishHistory.publishStatus, 'started'),
        gt(publishHistory.startedAt, new Date(now.getTime() - staleAfterMs)),
      ),
    )
    .limit(1);
  if (running) {
    throw new HttpError(409, 'PUBLISH_IN_PROGRESS', 'A publish is already running.');
  }

  const [run] = await db
    .insert(publishHistory)
    .values({ publishedById: adminUserId, startedAt: now })
    .returning({ id: publishHistory.id });
  const publishId = run!.id;

  const finish = (values: Partial<Row>) =>
    db
      .update(publishHistory)
      .set({ ...values, finishedAt: new Date() })
      .where(eq(publishHistory.id, publishId));

  const finished = deployHook()
    .then(({ hostingBuildId }) => finish({ publishStatus: 'succeeded', hostingBuildId }))
    .catch(() => finish({ publishStatus: 'failed' }))
    .then(
      () => undefined,
      () => undefined,
    );
  return { publishId, finished };
}

export async function getLatestPublish(db: Database): Promise<PublishRun | null> {
  const [row] = await db
    .select()
    .from(publishHistory)
    .orderBy(desc(publishHistory.startedAt), desc(publishHistory.id))
    .limit(1);
  return row ? toRun(row) : null;
}

/** "Last published" on the Overview: when the latest successful run finished. */
export async function getLastPublishedAt(db: Database): Promise<string | null> {
  const [row] = await db
    .select({ finishedAt: publishHistory.finishedAt })
    .from(publishHistory)
    .where(eq(publishHistory.publishStatus, 'succeeded'))
    .orderBy(desc(publishHistory.finishedAt))
    .limit(1);
  return row?.finishedAt?.toISOString() ?? null;
}
