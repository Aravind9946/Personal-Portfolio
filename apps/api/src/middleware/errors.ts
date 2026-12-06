import type { ErrorRequestHandler, RequestHandler } from 'express';

/** The one error shape every API error uses (docs/PLAN.md §5). */
export interface ErrorBody {
  error: { code: string; message: string; fields?: Record<string, string[]> };
}

export function errorBody(
  code: string,
  message: string,
  fields?: Record<string, string[]>,
): ErrorBody {
  return { error: fields ? { code, message, fields } : { code, message } };
}

/** Throw (or pass to next()) from routes and services to send a specific status and code. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/** JSON 404 for anything no route handled. */
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json(errorBody('NOT_FOUND', 'Not found.'));
};

/** Errors thrown by express.json() carry a `type` and `status`. */
function bodyParserError(error: unknown): { type: string } | undefined {
  if (typeof error === 'object' && error !== null && 'type' in error) {
    const { type } = error as { type: unknown };
    if (typeof type === 'string') return { type };
  }
  return undefined;
}

/**
 * Last middleware: turns any error into the shared shape. Unexpected errors are logged in full
 * (with the request id) but the client only ever sees a generic message, never a stack trace.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json(errorBody(error.code, error.message, error.fields));
    return;
  }

  const parserError = bodyParserError(error);
  if (parserError?.type === 'entity.too.large') {
    res.status(413).json(errorBody('PAYLOAD_TOO_LARGE', 'The request body is too large.'));
    return;
  }
  if (parserError?.type === 'entity.parse.failed') {
    res.status(400).json(errorBody('INVALID_JSON', 'The request body is not valid JSON.'));
    return;
  }

  req.log?.error({ err: error }, 'Unhandled error');
  res.status(500).json(errorBody('INTERNAL_ERROR', 'Something went wrong. Please try again.'));
};
