import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Island tests (`*.test.tsx`) opt into jsdom with a `@vitest-environment jsdom` comment.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 20_000,
  },
});
