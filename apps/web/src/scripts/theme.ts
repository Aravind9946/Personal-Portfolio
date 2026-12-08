/**
 * Theme button behaviour. The first paint is handled by the inline script in BaseLayout, which
 * also keeps the theme across page swaps; this file only switches it and keeps labels right.
 */
import { withThemeTransition } from '../motion/theme-transition';

const storageKey = 'theme';

const current = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

function syncLabels() {
  const label = current() === 'light' ? 'Switch to dark theme' : 'Switch to light theme';
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-label', label);
  });
}

document.addEventListener('click', (event) => {
  const button = (event.target as Element | null)?.closest('[data-theme-toggle]');
  if (!button) return;
  const next = current() === 'light' ? 'dark' : 'light';
  withThemeTransition(() => {
    document.documentElement.dataset.theme = next;
    syncLabels();
  });
  try {
    localStorage.setItem(storageKey, next);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
});

document.addEventListener('astro:page-load', syncLabels);
