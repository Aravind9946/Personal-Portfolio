import './abort-signal-shim';
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { withoutSignal } from './abort-signal-shim';
import { fakeApi, server } from './server';

// `pnpm test` runs every workspace at once; give screens time to settle on a busy machine.
configure({ asyncUtilTimeout: 10_000 });

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
  const mockedFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => mockedFetch(input, withoutSignal(init));
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  fakeApi.reset();
  // Node-environment tests (no DOM) stop here.
  if (typeof document === 'undefined') return;
  localStorage.clear();
  document.documentElement.dataset.theme = 'dark';
});
afterAll(() => server.close());
