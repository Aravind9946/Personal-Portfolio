/*
 * jsdom replaces AbortSignal, but Node's fetch/Request only accept Node's own. React Router and
 * Better Auth pass jsdom signals, so in tests every signal is left out (no test aborts a request).
 * Imported before MSW, whose fetch interceptor builds requests with the patched class.
 */
export function withoutSignal(init?: RequestInit): RequestInit | undefined {
  if (!init?.signal) return init;
  const { signal, ...rest } = init;
  void signal;
  return rest;
}

const NodeRequest = globalThis.Request;
globalThis.Request = class extends NodeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(input, withoutSignal(init));
  }
} as typeof Request;
