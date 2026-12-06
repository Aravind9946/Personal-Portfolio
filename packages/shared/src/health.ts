import { z } from 'zod';

/** Response of `GET /api/health`. The database check is added in milestone 3. */
export const healthResponseSchema = z.object({
  ok: z.literal(true),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
