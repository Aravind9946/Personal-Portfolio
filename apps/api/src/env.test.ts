import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

// Throwaway values made up for this test only.
const valid = {
  DATABASE_URL: 'postgres://user@localhost:5432/db',
  BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
  BETTER_AUTH_URL: 'http://localhost:4000',
};

describe('loadEnv', () => {
  it('applies defaults', () => {
    const env = loadEnv(valid);
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
    expect(env.CORS_ORIGINS).toEqual([]);
  });

  it('splits CORS_ORIGINS into a list', () => {
    const env = loadEnv({
      ...valid,
      CORS_ORIGINS: 'http://localhost:5173, http://localhost:4321',
    });
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:5173', 'http://localhost:4321']);
  });

  it('names the bad variables without printing their values', () => {
    const bad = { ...valid, PORT: 'not-a-number', BETTER_AUTH_SECRET: 'too-short' };
    expect(() => loadEnv(bad)).toThrow(
      'Missing or invalid environment variables: PORT, BETTER_AUTH_SECRET',
    );
    expect(() => loadEnv(bad)).not.toThrow(/not-a-number|too-short/);
  });

  it('uses local storage by default and needs every R2 variable for r2', () => {
    expect(loadEnv(valid).STORAGE_DRIVER).toBe('local');
    expect(() => loadEnv({ ...valid, STORAGE_DRIVER: 'r2', R2_BUCKET: 'media' })).toThrow(
      'Missing or invalid environment variables: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, MEDIA_PUBLIC_BASE_URL',
    );
  });

  it('requires the database and auth variables', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL/);
  });
});
