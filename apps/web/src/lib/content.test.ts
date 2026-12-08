import { describe, expect, it, vi } from 'vitest';
import { fetchContent, fixtureContent } from './content';

const api = 'https://api.example';
const quiet = { warn: () => {}, retryDelayMs: 0 };
const ok = (body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })) as unknown as typeof fetch;

describe('fetchContent', () => {
  it('uses the seed fixture when no API is set', async () => {
    const warn = vi.fn();
    const result = await fetchContent({ apiUrl: undefined, allowFixtureFallback: false, warn });
    expect(result.source).toBe('fixture');
    expect(result.content.myProfile?.greetingText).toBe("Hi, I'm Aravind.");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('PUBLIC_API_URL is not set'));
  });

  it('loads and checks the API content', async () => {
    const fetchImpl = ok(fixtureContent());
    const result = await fetchContent({
      apiUrl: `${api}/`,
      allowFixtureFallback: false,
      fetchImpl,
      ...quiet,
    });
    expect(result.source).toBe('api');
    expect(fetchImpl).toHaveBeenCalledWith(`${api}/api/public/content`, expect.anything());
  });

  it('fails the build when the content no longer matches the schema', async () => {
    const drifted = { ...fixtureContent(), socialMediaLinks: 'nope' };
    await expect(
      fetchContent({ apiUrl: api, allowFixtureFallback: true, fetchImpl: ok(drifted), ...quiet }),
    ).rejects.toThrow(/doesn't match the shared schema \(socialMediaLinks\)/);
  });

  it('retries while the API wakes up', async () => {
    let calls = 0;
    const fetchImpl = vi.fn(async () => {
      calls += 1;
      if (calls < 3) throw new TypeError('fetch failed');
      return new Response(JSON.stringify(fixtureContent()));
    }) as unknown as typeof fetch;
    const result = await fetchContent({
      apiUrl: api,
      allowFixtureFallback: false,
      fetchImpl,
      ...quiet,
    });
    expect(result.source).toBe('api');
    expect(calls).toBe(3);
  });

  it('fails a production build when the API stays down', async () => {
    const fetchImpl = vi.fn(
      async () => new Response('', { status: 503 }),
    ) as unknown as typeof fetch;
    await expect(
      fetchContent({ apiUrl: api, allowFixtureFallback: false, fetchImpl, ...quiet }),
    ).rejects.toThrow(
      "Couldn't load the site content from https://api.example/api/public/content: the API answered 503.",
    );
  });

  it('falls back to the fixture in dev when the API is down', async () => {
    const warn = vi.fn();
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    const result = await fetchContent({
      apiUrl: api,
      allowFixtureFallback: true,
      fetchImpl,
      attempts: 1,
      warn,
    });
    expect(result.source).toBe('fixture');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Couldn't reach"));
  });
});
