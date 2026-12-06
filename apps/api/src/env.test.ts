import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

describe('loadEnv', () => {
  it('applies defaults', () => {
    expect(loadEnv({})).toEqual({ NODE_ENV: 'development', PORT: 4000 });
  });

  it('names the bad variable without printing its value', () => {
    expect(() => loadEnv({ PORT: 'not-a-number' })).toThrow('Invalid environment variables: PORT');
    expect(() => loadEnv({ PORT: 'not-a-number' })).not.toThrow(/not-a-number/);
  });
});
