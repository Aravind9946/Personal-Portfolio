import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

afterEach(async () => {
  if (typeof document === 'undefined') return;
  const { cleanup, configure } = await import('@testing-library/react');
  // `pnpm test` runs every workspace at once; give islands time to settle on a busy machine.
  configure({ asyncUtilTimeout: 5000 });
  cleanup();
});
