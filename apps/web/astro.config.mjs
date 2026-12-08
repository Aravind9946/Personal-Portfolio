// @ts-check
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const { PUBLIC_SITE_URL } = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_');

export default defineConfig({
  output: 'static',
  site: PUBLIC_SITE_URL || 'http://localhost:4321',
  integrations: [
    react(),
    // The dev-only style guide stays out of the sitemap.
    sitemap({ filter: (page) => !page.includes('/styleguide') }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  server: { port: 4321 },
  telemetry: false,
});
