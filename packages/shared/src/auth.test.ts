import { describe, expect, it } from 'vitest';
import { changePasswordSchema } from './auth';

// Made-up values for this test only.
const valid = {
  currentPassword: 'old-test-value-1',
  newPassword: 'new-test-value-123',
  confirmPassword: 'new-test-value-123',
  signOutOtherBrowsers: true,
};

const messages = (input: unknown) =>
  changePasswordSchema.safeParse(input).error?.issues.map((issue) => issue.message) ?? [];

describe('changePasswordSchema', () => {
  it('accepts a long enough new password typed twice', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it('needs 12+ characters, a matching confirmation and a change', () => {
    expect(messages({ ...valid, newPassword: 'short', confirmPassword: 'short' })).toContain(
      'Use at least 12 characters.',
    );
    expect(messages({ ...valid, confirmPassword: 'something-else-1' })).toEqual([
      "The passwords don't match.",
    ]);
    expect(
      messages({
        ...valid,
        newPassword: valid.currentPassword,
        confirmPassword: valid.currentPassword,
      }),
    ).toContain('Choose a password you are not using now.');
  });
});
