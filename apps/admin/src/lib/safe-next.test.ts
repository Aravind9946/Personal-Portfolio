import { describe, expect, it } from 'vitest';
import { safeNextPath } from './safe-next';

describe('safeNextPath', () => {
  it('keeps paths inside the admin', () => {
    expect(safeNextPath('/experience?view=creator')).toBe('/experience?view=creator');
  });

  it('refuses anything that could leave the admin', () => {
    for (const next of [
      null,
      '',
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      '/sign-in',
    ]) {
      expect(safeNextPath(next)).toBe('/');
    }
  });
});
