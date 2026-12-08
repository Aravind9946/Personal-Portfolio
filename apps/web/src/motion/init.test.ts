// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startMotion, stopMotion } from './init';
import { stubMotionSetting } from './test-media';

// GSAP reads matchMedia when it loads, before the imports above run their code.
vi.hoisted(async () => (await import('./test-media')).installMotionSetting());

function page() {
  document.body.innerHTML = `
    <header><span data-scroll-progress></span>
      <a href="#top" data-nav-link aria-current="true">Home</a>
      <a href="#about" data-nav-link>About</a>
    </header>
    <main>
      <section><div data-horizon></div>
        <span data-rotating-words='["Singer","Actor"]'><span data-rotating-word>Singer</span></span>
        <span data-count-to="15">15</span><span data-count-to="[N]">[N]</span>
      </section>
      <section id="about"><h2 data-reveal>About</h2></section>
    </main>`;
}

afterEach(() => {
  stopMotion();
  stubMotionSetting(true);
});

describe('page motion', () => {
  it('with reduced motion: only quick fades, numbers and words stay as typed', () => {
    stubMotionSetting(true);
    page();
    startMotion();
    const heading = document.querySelector<HTMLElement>('[data-reveal]')!;
    expect(heading.style.opacity).toBe('0');
    expect(heading.style.transform).toBe('');
    expect(document.querySelector('[data-count-to="15"]')).toHaveTextContent('15');
    stopMotion();
    expect(heading.style.opacity).toBe('');
  });

  it('with motion: hides reveals below a 24 px rise and starts counting from zero', () => {
    stubMotionSetting(false);
    page();
    startMotion();
    const heading = document.querySelector<HTMLElement>('[data-reveal]')!;
    expect(heading.style.opacity).toBe('0');
    expect(heading.style.transform).toContain('24px');
    expect(document.querySelector('[data-count-to="15"]')).toHaveTextContent('0');
    expect(document.querySelector('[data-count-to="[N]"]')).toHaveTextContent('[N]');
    expect(document.documentElement.classList.contains('lenis')).toBe(true);
    stopMotion();
    expect(heading.style.opacity).toBe('');
    expect(document.documentElement.classList.contains('lenis')).toBe(false);
  });
});
