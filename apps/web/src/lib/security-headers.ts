/**
 * Security headers for the static site (docs/DEPLOY.md, "Security headers"). After each build the
 * `security-headers` integration writes them to `dist/_headers`, which Cloudflare Pages applies.
 */

/** Script elements the browser runs: no `type`, `module` or a JavaScript type. */
const runnableTypes = new Set(['', 'module', 'text/javascript', 'application/javascript']);
const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

/** The text of every inline script the browser runs (scripts with `src` and JSON data are skipped). */
export function inlineScripts(html: string): string[] {
  const scripts: string[] = [];
  for (const [, attributes = '', body = ''] of html.matchAll(scriptPattern)) {
    if (/\bsrc\s*=/i.test(attributes)) continue;
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attributes)?.[1]?.toLowerCase() ?? '';
    if (!runnableTypes.has(type) || body.trim() === '') continue;
    scripts.push(body);
  }
  return scripts;
}

/** `'sha256-…'` source for one inline script, as the Content-Security-Policy expects it. */
export async function scriptHash(script: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script));
  let binary = '';
  for (const byte of new Uint8Array(digest)) binary += String.fromCharCode(byte);
  return `'sha256-${btoa(binary)}'`;
}

/** Hashes of every inline script on every page, each once, sorted (stable output). */
export async function inlineScriptHashes(pages: string[]): Promise<string[]> {
  const scripts = new Set(pages.flatMap(inlineScripts));
  const hashes = await Promise.all([...scripts].map(scriptHash));
  return [...new Set(hashes)].sort();
}

/** `https://api.example.com/anything` → `https://api.example.com`; unset or invalid → undefined. */
export function originOf(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const { origin } = new URL(url);
    return origin === 'null' ? undefined : origin;
  } catch {
    return undefined;
  }
}

export interface SitePolicyOptions {
  /** Hashes of the inline scripts (theme bootstrap, island loaders, small bundled scripts). */
  scriptHashes: string[];
  /** The API origin: the contact form posts to it. */
  apiOrigin?: string;
}

/**
 * The site's Content-Security-Policy. Scripts: own files plus the hashed inline ones. Styles allow
 * inline (Astro's scoped and view-transition styles, style attributes). Images and media may come
 * from any HTTPS host (uploads live on the media domain). Only YouTube's privacy-enhanced player may
 * be framed. Nobody may frame the site.
 */
export function sitePolicy({ scriptHashes, apiOrigin }: SitePolicyOptions): string {
  const directives: [string, ...string[]][] = [
    ['default-src', "'self'"],
    ['script-src', "'self'", ...scriptHashes],
    ['style-src', "'self'", "'unsafe-inline'"],
    ['img-src', "'self'", 'data:', 'https:'],
    ['media-src', "'self'", 'https:'],
    ['font-src', "'self'", 'data:'],
    ['connect-src', "'self'", ...(apiOrigin ? [apiOrigin] : [])],
    ['frame-src', 'https://www.youtube-nocookie.com'],
    ['object-src', "'none'"],
    ['base-uri', "'self'"],
    ['form-action', "'self'"],
    ['frame-ancestors', "'none'"],
    ['upgrade-insecure-requests'],
  ];
  return directives.map((parts) => parts.join(' ')).join('; ');
}

/** The `_headers` file (Cloudflare Pages format) for the built site. */
export function siteHeadersFile(options: SitePolicyOptions): string {
  return [
    '# Written by apps/web/integrations/security-headers.mjs after each build. Do not edit.',
    '/*',
    `  Content-Security-Policy: ${sitePolicy(options)}`,
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    '  Cross-Origin-Opener-Policy: same-origin',
    '  Strict-Transport-Security: max-age=31536000',
    '/_astro/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
  ].join('\n');
}
