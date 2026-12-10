/**
 * Production only: the Cloudflare Pages Function in `functions/api/[[path]].ts` sends the Studio's
 * `/api/*` requests to the API, so the login cookie belongs to the Studio's own domain
 * (first-party, `SameSite=Lax`; docs/PLAN.md §9). In development the Vite proxy does the same.
 */

const errorResponse = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

/** `API_ORIGIN` must be an https origin (http only for localhost). Anything else → undefined. */
export function apiOriginFrom(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

/** Same path and query on the API. The browser's headers go along, except `Host`. */
export async function proxyToApi(
  request: Request,
  apiOriginSetting: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const apiOrigin = apiOriginFrom(apiOriginSetting);
  if (!apiOrigin) {
    return errorResponse(503, 'API_NOT_CONFIGURED', 'The Studio is not connected to the API yet.');
  }
  const incoming = new URL(request.url);
  const target = new URL(`${incoming.pathname}${incoming.search}`, apiOrigin);
  const headers = new Headers(request.headers);
  headers.delete('host');
  // The visitor's address, for the API's per-IP limits (Cloudflare puts it in CF-Connecting-IP).
  const visitorIp = request.headers.get('cf-connecting-ip');
  if (visitorIp) headers.set('x-forwarded-for', visitorIp);
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  try {
    return await fetchImpl(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    });
  } catch {
    return errorResponse(502, 'API_UNREACHABLE', "Couldn't reach the API. Try again in a minute.");
  }
}
