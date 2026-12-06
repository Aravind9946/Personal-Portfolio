import { z } from 'zod';

/**
 * Validated environment. Values are never logged; only variable names appear in errors.
 * More variables are added as milestones need them (see .env.example).
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//),
  /** Signs session cookies. At least 32 characters; generate with `openssl rand -hex 32`. */
  BETTER_AUTH_SECRET: z.string().min(32),
  /** Public URL of this API, e.g. http://localhost:4000. */
  BETTER_AUTH_URL: z.url(),
  /** Comma-separated origins allowed to call the API with cookies (the admin, the site). */
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.url())),
  /** Number of proxies in front of the API (0 locally; 1 on Render/Railway). */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  /** Where uploaded files are served from. Defaults to `${BETTER_AUTH_URL}/media`. */
  MEDIA_PUBLIC_BASE_URL: z.url().optional(),
  /** Key for hashing contact-form IPs (16+ chars). Defaults to a key derived from BETTER_AUTH_SECRET. */
  IP_HASH_SALT: z.string().min(16).optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => issue.path[0]))].join(', ');
    throw new Error(`Missing or invalid environment variables: ${names}`);
  }
  return result.data;
}
