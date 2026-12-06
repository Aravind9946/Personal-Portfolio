/**
 * Where to go after signing in. Only paths inside the admin are allowed: `//evil.com` or
 * `https://evil.com` would otherwise turn the sign-in page into an open redirect.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  if (next.startsWith('/sign-in')) return '/';
  return next;
}
