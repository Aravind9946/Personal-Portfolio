import { z } from 'zod';

/** Admin sign-in form (DESIGN.md §4.1). The API's Better Auth endpoint checks the same fields. */
export const signInSchema = z.object({
  email: z.email('Enter your email address.').trim().max(254),
  password: z.string().min(1, 'Enter your password.').max(256),
  /** "Keep me signed in": a long session instead of one that ends with the browser. */
  rememberMe: z.boolean(),
});
export type SignInInput = z.infer<typeof signInSchema>;

/** Matches the API's Better Auth `minPasswordLength`. */
export const minPasswordLength = 12;

/** Settings → Change password. Better Auth's `/change-password` checks the current password. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.').max(256),
    newPassword: z
      .string()
      .min(minPasswordLength, `Use at least ${minPasswordLength} characters.`)
      .max(128, 'Use at most 128 characters.'),
    confirmPassword: z.string(),
    /** Sign out every other browser at the same time. */
    signOutOtherBrowsers: z.boolean(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "The passwords don't match.",
    path: ['confirmPassword'],
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    message: 'Choose a password you are not using now.',
    path: ['newPassword'],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
