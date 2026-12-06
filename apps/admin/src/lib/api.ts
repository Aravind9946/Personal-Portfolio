import { apiBaseUrl } from './config';

/** An error response from the API (`{ error: { code, message, fields? } }`, docs/PLAN.md §5). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Shown when the API sent no readable message (or could not be reached). */
export const fallbackErrorMessage = 'Something went wrong. Please try again.';

/** Reads `{ error: { code, message } }` (our API) or `{ code, message }` (Better Auth). */
export function readErrorBody(status: number, body: unknown): ApiError {
  const outer = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const inner = (
    typeof outer.error === 'object' && outer.error !== null ? outer.error : outer
  ) as Record<string, unknown>;
  const message =
    typeof inner.message === 'string' && inner.message ? inner.message : fallbackErrorMessage;
  const code = typeof inner.code === 'string' ? inner.code : 'UNKNOWN';
  const fields =
    typeof inner.fields === 'object' && inner.fields !== null
      ? (inner.fields as Record<string, string[]>)
      : undefined;
  return new ApiError(status, code, message, fields);
}

/** JSON request to the API with the session cookie. Throws ApiError on any non-2xx answer. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers, credentials: 'include' });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', fallbackErrorMessage);
  }
  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw readErrorBody(response.status, body);
  return body as T;
}
