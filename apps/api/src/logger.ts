import { randomUUID } from 'node:crypto';
import { type DestinationStream, pino, type Logger } from 'pino';
import { pinoHttp } from 'pino-http';

export type { Logger };

/**
 * Structured JSON logs. Cookies, auth headers and password fields are always replaced with
 * "[hidden]", so secrets never reach the logs. Tests pass level "silent".
 */
export function createLogger(
  options: { level: string; pretty?: boolean },
  /** Tests pass a stream to read what was logged. */
  destination?: DestinationStream,
): Logger {
  const config = {
    level: options.level,
    redact: {
      paths: [
        'req.headers.cookie',
        'req.headers.authorization',
        'res.headers["set-cookie"]',
        '*.password',
        '*.newPassword',
        '*.currentPassword',
      ],
      censor: '[hidden]',
    },
    ...(options.pretty && !destination
      ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
      : {}),
  };
  return destination ? pino(config, destination) : pino(config);
}

/** One log line per request, with a request id (also sent back as `X-Request-Id`). */
export function requestLogger(logger: Logger) {
  return pinoHttp({
    logger,
    genReqId: (_req, res) => {
      const id = randomUUID();
      res.setHeader('X-Request-Id', id);
      return id;
    },
    // Bodies and headers are never logged; only method, url and status.
    serializers: {
      req: (req: { id: unknown; method: unknown; url: unknown }) => ({
        id: req.id,
        method: req.method,
        url: req.url,
      }),
      res: (res: { statusCode: unknown }) => ({ statusCode: res.statusCode }),
    },
    customLogLevel: (_req, res, error) =>
      error || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
  });
}
