import { proxyToApi } from '../../src/lib/api-proxy';

/** Cloudflare Pages Function: every `/api/*` request goes to the API (see src/lib/api-proxy.ts). */
export const onRequest = (context: { request: Request; env: { API_ORIGIN?: string } }) =>
  proxyToApi(context.request, context.env.API_ORIGIN);
