import { animatePanel } from '../motion/accordion';

/**
 * Experience cards: "Show details" / "Hide details" toggle the panel, the card outline and the
 * timeline dot. Works with server-rendered markup (`data-accordion-*`); idempotent per page load.
 */
export function setUpAccordions(root: ParentNode = document) {
  root.querySelectorAll<HTMLButtonElement>('[data-accordion-button]').forEach((button) => {
    if (button.dataset.ready) return;
    button.dataset.ready = 'true';
    button.addEventListener('click', () => toggle(button));
  });
}

export function toggle(button: HTMLButtonElement) {
  const open = button.getAttribute('aria-expanded') !== 'true';
  const item = button.closest('[data-accordion-item]');
  const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');
  button.setAttribute('aria-expanded', String(open));
  if (panel) animatePanel(panel, open);
  const card = item?.querySelector('[data-accordion-card]');
  card?.classList.toggle('border-border-strong', open);
  card?.classList.toggle('border-border', !open);
  const dot = item?.querySelector('[data-timeline-dot]');
  dot?.classList.toggle('bg-timeline-dot', open);
  dot?.classList.toggle('bg-bg', !open);
}
