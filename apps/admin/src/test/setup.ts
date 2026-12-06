import './abort-signal-shim';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { withoutSignal } from './abort-signal-shim';
import { fakeApi, server } from './server';

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
  const mockedFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => mockedFetch(input, withoutSignal(init));
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  fakeApi.reset();
  localStorage.clear();
  document.documentElement.dataset.theme = 'dark';
});
afterAll(() => server.close());
