import gsap from 'gsap';
import { prefersReducedMotion } from './env';

/** Experience details open and close with a height animation; instantly with reduced motion. */
export function animatePanel(panel: HTMLElement, open: boolean) {
  gsap.killTweensOf(panel);
  if (prefersReducedMotion()) {
    panel.hidden = !open;
    return;
  }
  if (open) {
    panel.hidden = false;
    gsap.fromTo(
      panel,
      { height: 0, opacity: 0 },
      {
        height: 'auto',
        opacity: 1,
        duration: 0.35,
        ease: 'power2.out',
        clearProps: 'height,opacity',
      },
    );
  } else {
    gsap.to(panel, {
      height: 0,
      opacity: 0,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        panel.hidden = true;
        gsap.set(panel, { clearProps: 'height,opacity' });
      },
    });
  }
}
