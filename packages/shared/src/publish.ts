import { z } from 'zod';
import { publishRunStatusValues } from './enums';

/** `POST /api/admin/publish` → 202: the rebuild was asked for; follow it with `GET …/latest`. */
export const publishStartedResponseSchema = z.object({ publishId: z.uuid() });
export type PublishStartedResponse = z.infer<typeof publishStartedResponseSchema>;

/** One "Publish changes" run. */
export const publishRunSchema = z.object({
  id: z.uuid(),
  publishStatus: z.enum(publishRunStatusValues),
  hostingBuildId: z.string().nullable(),
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
});
export type PublishRun = z.infer<typeof publishRunSchema>;

/** `GET /api/admin/publish/latest`: the newest run, or null before the first publish. */
export const latestPublishResponseSchema = z.object({ latest: publishRunSchema.nullable() });
export type LatestPublishResponse = z.infer<typeof latestPublishResponseSchema>;
