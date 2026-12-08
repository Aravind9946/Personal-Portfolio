import { prefersReducedMotion } from './env';

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown;
};

/** Theme switch (DESIGN.md §3.9): a short cross-fade where the browser supports it, else instant. */
export function withThemeTransition(apply: () => void) {
  const doc = document as ViewTransitionDocument;
  if (prefersReducedMotion() || typeof doc.startViewTransition !== 'function') {
    apply();
    return;
  }
  doc.startViewTransition(apply);
}
