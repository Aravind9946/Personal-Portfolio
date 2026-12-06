import { fakeApi } from './server';

/** Requests the app sent to `/api/admin<path>` with this method. */
export const callsTo = (method: string, path: string) =>
  fakeApi.calls.filter((call) => call.method === method && call.path === `/api/admin${path}`);
