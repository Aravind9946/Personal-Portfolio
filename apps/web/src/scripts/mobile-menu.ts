/**
 * Phone / tablet menu (agreed in M18): the menu button opens a panel under the nav bar and dims the
 * page. Esc, the backdrop, a link, moving focus away or widening past `lg` close it.
 */
const desktop = '(min-width: 1024px)';

export function setUpMobileMenu(root: Document = document) {
  const button = root.querySelector<HTMLButtonElement>('[data-menu-button]');
  const panel = root.querySelector<HTMLElement>('[data-menu-panel]');
  const backdrop = root.querySelector<HTMLElement>('[data-menu-backdrop]');
  const header = root.querySelector<HTMLElement>('[data-site-header]');
  if (!button || !panel || !header || button.dataset.ready) return;
  button.dataset.ready = 'true';

  const isOpen = () => button.getAttribute('aria-expanded') === 'true';

  const close = ({ returnFocus = false } = {}) => {
    if (!isOpen()) return;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Open menu');
    panel.hidden = true;
    if (backdrop) backdrop.hidden = true;
    root.documentElement.style.removeProperty('overflow');
    document.dispatchEvent(new CustomEvent('site-menu:toggle', { detail: { open: false } }));
    if (returnFocus) button.focus();
  };

  const open = () => {
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-label', 'Close menu');
    panel.hidden = false;
    if (backdrop) backdrop.hidden = false;
    root.documentElement.style.overflow = 'hidden';
    document.dispatchEvent(new CustomEvent('site-menu:toggle', { detail: { open: true } }));
    panel.querySelector<HTMLElement>('a, button')?.focus();
  };

  button.addEventListener('click', () => (isOpen() ? close() : open()));
  backdrop?.addEventListener('click', () => close());
  panel.addEventListener('click', (event) => {
    if ((event.target as Element).closest('[data-menu-link]')) close();
  });
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      close({ returnFocus: true });
    }
  });
  header.addEventListener('focusout', (event) => {
    const next = event.relatedTarget as Node | null;
    if (isOpen() && next && !header.contains(next)) close();
  });
  const query = window.matchMedia?.(desktop);
  query?.addEventListener('change', (event) => {
    if (event.matches) close();
  });
  document.addEventListener('astro:before-swap', () => close(), { once: true });
}
