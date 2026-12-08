import { describe, expect, it } from 'vitest';
import { toUrlName } from './url-name';

describe('toUrlName', () => {
  it('makes a lowercase, dashed name', () => {
    expect(toUrlName('My API Project!')).toBe('my-api-project');
    expect(toUrlName('  Café — ERP  ')).toBe('cafe-erp');
    expect(toUrlName('***')).toBe('');
  });

  it('stays within 80 characters without a trailing dash', () => {
    const name = toUrlName(`${'a'.repeat(79)} b`);
    expect(name).toHaveLength(79);
    expect(name.endsWith('-')).toBe(false);
  });
});
