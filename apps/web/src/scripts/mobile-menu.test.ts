// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { setUpMobileMenu } from './mobile-menu';

function render() {
  document.body.innerHTML = `
    <header data-site-header>
      <button data-menu-button aria-expanded="false" aria-label="Open menu">Menu</button>
      <div data-menu-panel hidden>
        <a href="#about" data-menu-link>About</a>
        <a href="/creator">Creator</a>
      </div>
    </header>
    <div data-menu-backdrop hidden></div>
    <a href="#main" id="outside">Outside</a>`;
  setUpMobileMenu();
  setUpMobileMenu(); // a second page-load event must not add a second handler
  return {
    button: document.querySelector<HTMLButtonElement>('[data-menu-button]')!,
    panel: document.querySelector<HTMLElement>('[data-menu-panel]')!,
    backdrop: document.querySelector<HTMLElement>('[data-menu-backdrop]')!,
  };
}

describe('mobile menu', () => {
  beforeEach(() => {
    document.documentElement.style.removeProperty('overflow');
  });

  it('opens the panel, dims and locks the page, and focuses the first link', () => {
    const { button, panel, backdrop } = render();
    button.click();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-label', 'Close menu');
    expect(panel.hidden).toBe(false);
    expect(backdrop.hidden).toBe(false);
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.activeElement).toHaveTextContent('About');
    button.click();
    expect(panel.hidden).toBe(true);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('closes with Esc (focus back on the button), a link or the backdrop', () => {
    const { button, panel, backdrop } = render();
    button.click();
    panel
      .querySelector('a')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(button);

    button.click();
    panel.querySelector<HTMLAnchorElement>('[data-menu-link]')!.click();
    expect(panel.hidden).toBe(true);

    button.click();
    backdrop.click();
    expect(panel.hidden).toBe(true);
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when focus moves out of the nav', () => {
    const { button, panel } = render();
    button.click();
    document.getElementById('outside')!.focus();
    expect(panel.hidden).toBe(true);
  });
});
