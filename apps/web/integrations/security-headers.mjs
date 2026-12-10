import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { inlineScriptHashes, originOf, siteHeadersFile } from '../src/lib/security-headers';

/**
 * After `astro build`: hashes every inline script in the built pages and writes `dist/_headers`
 * (Content-Security-Policy and the other security headers, applied by Cloudflare Pages).
 *
 * @param {{ apiUrl?: string }} options `PUBLIC_API_URL` (the contact form posts to it)
 * @returns {import('astro').AstroIntegration}
 */
export function securityHeaders({ apiUrl }) {
  return {
    name: 'security-headers',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const folder = fileURLToPath(dir);
        const files = (await readdir(folder, { recursive: true })).filter((file) =>
          file.endsWith('.html'),
        );
        const pages = await Promise.all(files.map((file) => readFile(`${folder}/${file}`, 'utf8')));
        const scriptHashes = await inlineScriptHashes(pages);
        await writeFile(
          `${folder}/_headers`,
          siteHeadersFile({ scriptHashes, apiOrigin: originOf(apiUrl) }),
        );
        logger.info(`_headers written (${scriptHashes.length} inline script hashes).`);
      },
    },
  };
}
