/**
 * Asks the host (Cloudflare Pages / Vercel) to rebuild the public site. Resolves with the host's
 * build id when it returns one; rejects when the host refuses or does not answer.
 */
export type DeployHook = () => Promise<{ hostingBuildId: string | null }>;

/** How long to wait for the host to accept the request. */
const timeoutMs = 15_000;

/** Pulls a build id out of the host's reply (Cloudflare: `result.id`, Vercel: `job.id`). */
export function readHostingBuildId(reply: unknown): string | null {
  if (typeof reply !== 'object' || reply === null) return null;
  const { result, job, id } = reply as {
    result?: { id?: unknown };
    job?: { id?: unknown };
    id?: unknown;
  };
  const found = result?.id ?? job?.id ?? id;
  return typeof found === 'string' && found.length <= 200 ? found : null;
}

/**
 * The real hook: POST to DEPLOY_HOOK_URL. The URL works like a password, so it is never logged
 * or put in error messages.
 */
export function createDeployHook(url: string, fetchFn: typeof fetch = fetch): DeployHook {
  return async () => {
    const response = await fetchFn(url, { method: 'POST', signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new Error(`The host refused the rebuild (HTTP ${response.status}).`);
    const reply: unknown = await response.json().catch(() => null);
    return { hostingBuildId: readHostingBuildId(reply) };
  };
}
