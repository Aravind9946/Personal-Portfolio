import { describe, expect, it } from 'vitest';
import {
  inlineScriptHashes,
  inlineScripts,
  originOf,
  scriptHash,
  siteHeadersFile,
  sitePolicy,
} from './security-headers';

const page = `<head>
<script>(function(){ document.documentElement.dataset.theme = 'dark'; })();</script>
<script type="application/ld+json">{"@type":"Person"}</script>
<script type="module" src="/_astro/router.js"></script>
<script type="module">console.log('menu');</script>
<script></script>
</head>`;

describe('inline scripts', () => {
  it('keeps only inline scripts the browser runs', () => {
    expect(inlineScripts(page)).toEqual([
      "(function(){ document.documentElement.dataset.theme = 'dark'; })();",
      "console.log('menu');",
    ]);
  });

  it('hashes the exact script text the way browsers check it', async () => {
    // Known SHA-256 of "abc" (FIPS 180-2 test vector), base64.
    expect(await scriptHash('abc')).toBe("'sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='");
  });

  it('lists each hash once across pages, sorted', async () => {
    const hashes = await inlineScriptHashes([page, page, '<script>let a = 1;</script>']);
    expect(hashes).toHaveLength(3);
    expect(hashes).toEqual([...hashes].sort());
  });
});

describe('site policy', () => {
  it('allows own scripts plus the hashed ones, the API for the form and only the YouTube player', () => {
    const policy = sitePolicy({
      scriptHashes: ["'sha256-abc'"],
      apiOrigin: 'https://api.example.com',
    });
    expect(policy).toContain("script-src 'self' 'sha256-abc';");
    expect(policy).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(policy).toContain("connect-src 'self' https://api.example.com;");
    expect(policy).toContain('frame-src https://www.youtube-nocookie.com;');
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
  });

  it('without an API only the site itself can be called', () => {
    expect(sitePolicy({ scriptHashes: [] })).toContain("connect-src 'self';");
  });

  it('writes the Cloudflare Pages headers file with long caching for built assets', () => {
    const file = siteHeadersFile({ scriptHashes: [] });
    expect(file).toMatch(/^\/\*\n {2}Content-Security-Policy: /m);
    expect(file).toContain('  X-Content-Type-Options: nosniff');
    expect(file).toContain('/_astro/*\n  Cache-Control: public, max-age=31536000, immutable');
  });
});

describe('originOf', () => {
  it('keeps only the origin of a valid URL', () => {
    expect(originOf('https://api.example.com/base/')).toBe('https://api.example.com');
    expect(originOf('')).toBeUndefined();
    expect(originOf('not a url')).toBeUndefined();
    expect(originOf(undefined)).toBeUndefined();
  });
});
