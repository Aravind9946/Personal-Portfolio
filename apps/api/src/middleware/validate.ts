import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { HttpError } from './errors';

interface Schemas<B extends z.ZodType, Q extends z.ZodType, P extends z.ZodType> {
  body?: B;
  query?: Q;
  params?: P;
}

/** What validate() leaves in `res.locals.input` for the route handler. */
export interface ValidatedInput<B = unknown, Q = unknown, P = unknown> {
  input: { body: B; query: Q; params: P };
}

/** Turns zod issues into `{ "field.path": ["message", …] }`. */
export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_';
    (fields[key] ??= []).push(issue.message);
  }
  return fields;
}

/**
 * Parses body / query / params with zod schemas from @portfolio/shared. Unknown keys are dropped
 * (zod's default for objects). On failure: 400 with per-field messages. On success the parsed
 * values are in `res.locals.input` (Express 5 makes req.query read-only, so we don't overwrite it).
 */
export function validate<
  B extends z.ZodType = z.ZodUnknown,
  Q extends z.ZodType = z.ZodUnknown,
  P extends z.ZodType = z.ZodUnknown,
>(
  schemas: Schemas<B, Q, P>,
): RequestHandler<
  Record<string, string>,
  unknown,
  unknown,
  unknown,
  ValidatedInput<z.output<B>, z.output<Q>, z.output<P>>
> {
  return (req, res, next) => {
    const parts = [
      ['body', schemas.body, req.body],
      ['query', schemas.query, req.query],
      ['params', schemas.params, req.params],
    ] as const;

    const input: Record<string, unknown> = {};
    const fields: Record<string, string[]> = {};
    for (const [part, schema, value] of parts) {
      if (!schema) {
        input[part] = value;
        continue;
      }
      const result = schema.safeParse(value);
      if (result.success) {
        input[part] = result.data;
      } else {
        for (const [key, messages] of Object.entries(fieldErrors(result.error))) {
          fields[part === 'body' ? key : `${part}.${key}`] = messages;
        }
      }
    }

    if (Object.keys(fields).length > 0) {
      next(new HttpError(400, 'VALIDATION_FAILED', 'Some fields are not valid.', fields));
      return;
    }
    res.locals.input = input as ValidatedInput<z.output<B>, z.output<Q>, z.output<P>>['input'];
    next();
  };
}
