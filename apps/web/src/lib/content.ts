import { type PublicContent, publicContentSchema } from '@portfolio/shared';
import fixture from '../data/fixture-content.json';

export type ContentSource = 'api' | 'fixture';

export interface FetchContentOptions {
  /** `PUBLIC_API_URL`. Unset: build from the seed fixture. */
  apiUrl: string | undefined;
  /** When the API can't be reached: use the fixture (dev) or fail the build (production). */
  allowFixtureFallback: boolean;
  fetchImpl?: typeof fetch;
  /** Free hosting tiers sleep; the first request can take ~30–50 s while the API wakes up. */
  attempts?: number;
  timeoutMs?: number;
  retryDelayMs?: number;
  warn?: (message: string) => void;
}

/** The seed content (docs/DESIGN.md copy), kept in step by apps/api's web-fixture test. */
export function fixtureContent(): PublicContent {
  return publicContentSchema.parse(fixture);
}

/**
 * Fetches `GET /api/public/content` and checks it with the shared schema. A response that doesn't
 * match the schema always fails the build: the site and the API have drifted apart.
 */
export async function fetchContent({
  apiUrl,
  allowFixtureFallback,
  fetchImpl = fetch,
  attempts = 3,
  timeoutMs = 45_000,
  retryDelayMs = 2_000,
  warn = console.warn,
}: FetchContentOptions): Promise<{ content: PublicContent; source: ContentSource }> {
  if (!apiUrl) {
    warn('PUBLIC_API_URL is not set: building the site from the seed fixture.');
    return { content: fixtureContent(), source: 'fixture' };
  }
  const url = `${apiUrl.replace(/\/+$/, '')}/api/public/content`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let body: unknown;
    try {
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new Error(`the API answered ${response.status}`);
      body = await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      continue;
    }
    const parsed = publicContentSchema.safeParse(body);
    if (!parsed.success) {
      const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))];
      throw new Error(
        `The content from ${url} doesn't match the shared schema (${fields.slice(0, 5).join(', ')}). ` +
          'Update the API and the site together.',
      );
    }
    return { content: parsed.data, source: 'api' };
  }
  const reason = lastError instanceof Error ? lastError.message : String(lastError);
  if (allowFixtureFallback) {
    warn(`Couldn't reach ${url} (${reason}): showing the seed fixture instead.`);
    return { content: fixtureContent(), source: 'fixture' };
  }
  throw new Error(`Couldn't load the site content from ${url}: ${reason}.`);
}

let cached: Promise<{ content: PublicContent; source: ContentSource }> | undefined;

/** The content for this build (fetched once, shared by every page). */
export function loadContent() {
  cached ??= fetchContent({
    apiUrl: import.meta.env.PUBLIC_API_URL,
    allowFixtureFallback: import.meta.env.DEV,
  });
  return cached;
}
