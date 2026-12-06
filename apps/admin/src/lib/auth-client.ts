import { createAuthClient } from 'better-auth/react';
import { apiBaseUrl } from './config';
import { ApiError, fallbackErrorMessage } from './api';

/** Better Auth client for sign-in, session and sign-out (cookies are first-party; PLAN.md §9). */
export const authClient = createAuthClient({
  baseURL: `${apiBaseUrl || window.location.origin}/api/auth`,
  // Look up fetch on every request rather than once at start-up (lets tests mock the network).
  fetchOptions: { customFetchImpl: (input, init) => fetch(input, init) },
});

/** Better Auth's error object (`{ status, message?, code?, error? }`) as an ApiError. */
export function toApiError(error: {
  status: number;
  message?: string;
  code?: string;
  error?: unknown;
}): ApiError {
  const inner =
    typeof error.error === 'object' && error.error !== null
      ? (error.error as { message?: unknown; code?: unknown })
      : undefined;
  const message =
    error.message ||
    (typeof inner?.message === 'string' ? inner.message : '') ||
    fallbackErrorMessage;
  const code = error.code ?? (typeof inner?.code === 'string' ? inner.code : 'UNKNOWN');
  return new ApiError(error.status, code, message);
}
