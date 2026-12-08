// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { setUpAccordions } from './accordion';

function render(open: boolean) {
  document.body.innerHTML = `
    <li data-accordion-item>
      <span data-timeline-dot class="${open ? 'bg-timeline-dot' : 'bg-bg'}"></span>
      <article data-accordion-card class="${open ? 'border-border-strong' : 'border-border'}">
        <button data-accordion-button aria-expanded="${open}" aria-controls="panel">Details</button>
        <div id="panel" ${open ? '' : 'hidden'}>Highlights</div>
      </article>
    </li>`;
  setUpAccordions();
  setUpAccordions(); // a second page-load event must not add a second handler
  return {
    button: document.querySelector('button')!,
    panel: document.getElementById('panel')!,
    card: document.querySelector('article')!,
    dot: document.querySelector('[data-timeline-dot]')!,
  };
}

describe('experience accordion', () => {
  it('opens and closes the panel, outline and dot', () => {
    const { button, panel, card, dot } = render(false);
    button.click();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    expect(card.classList.contains('border-border-strong')).toBe(true);
    expect(dot.classList.contains('bg-timeline-dot')).toBe(true);
    button.click();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    expect(card.classList.contains('border-border')).toBe(true);
    expect(dot.classList.contains('bg-bg')).toBe(true);
  });
});
