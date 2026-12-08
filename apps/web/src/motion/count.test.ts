import { describe, expect, it } from 'vitest';
import { formatCount, parseCountTarget } from './count';

describe('count-up targets', () => {
  it('counts plain numbers and keeps their decimals', () => {
    expect(parseCountTarget('15')).toEqual({ value: 15, decimals: 0 });
    expect(parseCountTarget(' 2.8 ')).toEqual({ value: 2.8, decimals: 1 });
    expect(formatCount(1.234, 1)).toBe('1.2');
    expect(formatCount(7.6, 0)).toBe('8');
  });

  it('leaves placeholders and text alone', () => {
    expect(parseCountTarget('[N]')).toBeNull();
    expect(parseCountTarget('10k')).toBeNull();
    expect(parseCountTarget('')).toBeNull();
  });
});
