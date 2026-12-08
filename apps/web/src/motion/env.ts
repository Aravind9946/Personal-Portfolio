/** Motion lives in this folder only (CLAUDE.md). Everything checks the visitor's motion setting. */
export const motionOk = '(prefers-reduced-motion: no-preference)';
export const motionReduced = '(prefers-reduced-motion: reduce)';

/** True when animations should be skipped (or the browser can't tell, e.g. in tests). */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return !window.matchMedia(motionOk).matches;
}
