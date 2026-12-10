// @ts-check
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { securityHeaders } from './integrations/security-headers.mjs';

const { PUBLIC_SITE_URL, PUBLIC_API_URL } = loadEnv(
  process.env.NODE_ENV ?? 'production',
  process.cwd(),
  'PUBLIC_',
);

export default defineConfig({
  output: 'static',
  site: PUBLIC_SITE_URL || 'http://localhost:4321',
  integrations: [
    react(),
    // The dev-only style guide stays out of the sitemap.
    sitemap({ filter: (page) => !page.includes('/styleguide') }),
    // dist/_headers: Content-Security-Policy with hashes of the inline scripts (docs/DEPLOY.md).
    securityHeaders({ apiUrl: PUBLIC_API_URL }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  server: { port: 4321 },
  telemetry: false,
});
