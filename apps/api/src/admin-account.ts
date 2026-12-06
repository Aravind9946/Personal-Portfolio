import { z } from 'zod';
import type { Auth } from './auth';

const adminInputSchema = z.object({
  email: z.email().transform((email) => email.trim().toLowerCase()),
  password: z.string(),
  name: z.string().trim().min(1).max(80),
});

export type AdminInput = z.input<typeof adminInputSchema>;

/**
 * Creates the single admin, or resets its password when it already exists.
 * - no admin yet → create it (`created`)
 * - admin with this email → set the new password and sign out every browser (`password_updated`)
 * - admin with another email → refuse: there is only ever one admin
 * Errors mention field names, never the values.
 */
export async function createOrUpdateAdmin(
  auth: Auth,
  input: AdminInput,
): Promise<'created' | 'password_updated'> {
  const parsed = adminInputSchema.safeParse(input);
  if (!parsed.success) {
    const names = [...new Set(parsed.error.issues.map((issue) => issue.path[0]))].join(', ');
    throw new Error(`Invalid admin details: ${names}`);
  }
  const { email, password, name } = parsed.data;

  const ctx = await auth.$context;
  const { minPasswordLength, maxPasswordLength } = ctx.password.config;
  if (password.length < minPasswordLength || password.length > maxPasswordLength) {
    throw new Error(
      `The password must be ${minPasswordLength}–${maxPasswordLength} characters long.`,
    );
  }
  const passwordHash = await ctx.password.hash(password);

  const existing = await ctx.internalAdapter.findUserByEmail(email);
  if (existing) {
    await ctx.internalAdapter.updatePassword(existing.user.id, passwordHash);
    await ctx.internalAdapter.deleteUserSessions(existing.user.id);
    return 'password_updated';
  }

  if ((await ctx.internalAdapter.countTotalUsers()) > 0) {
    throw new Error(
      'An admin with a different email already exists. This site has a single admin; ' +
        'use that email to reset its password.',
    );
  }

  const user = await ctx.internalAdapter.createUser(
    { email, name, emailVerified: true },
    { method: 'admin' },
  );
  await ctx.internalAdapter.createAccount({
    userId: user.id,
    providerId: 'credential',
    accountId: user.id,
    password: passwordHash,
  });
  return 'created';
}
