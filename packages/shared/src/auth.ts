import { z } from 'zod';

/** Admin sign-in form (DESIGN.md §4.1). The API's Better Auth endpoint checks the same fields. */
export const signInSchema = z.object({
  email: z.email('Enter your email address.').trim().max(254),
  password: z.string().min(1, 'Enter your password.').max(256),
  /** "Keep me signed in": a long session instead of one that ends with the browser. */
  rememberMe: z.boolean(),
});
export type SignInInput = z.infer<typeof signInSchema>;
