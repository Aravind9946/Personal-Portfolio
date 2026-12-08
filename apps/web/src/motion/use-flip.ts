import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { type RefObject, useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from './env';

gsap.registerPlugin(Flip);

/**
 * Gallery filter FLIP (DESIGN.md §3.9): call `capture()` right before the change; cards then glide
 * to their new places when `key` changes. Instant with reduced motion.
 */
export function useFlip(container: RefObject<HTMLElement | null>, key: unknown) {
  const state = useRef<Flip.FlipState | null>(null);

  useLayoutEffect(() => {
    const captured = state.current;
    state.current = null;
    const element = container.current;
    if (!captured || !element || prefersReducedMotion()) return;
    const tween = Flip.from(captured, {
      targets: element.querySelectorAll('[data-flip-id]'),
      duration: 0.45,
      ease: 'power2.inOut',
      absolute: true,
      onEnter: (entering) =>
        gsap.fromTo(
          entering,
          { opacity: 0, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.35 },
        ),
    });
    return () => {
      tween.kill();
    };
  }, [container, key]);

  return {
    capture() {
      const element = container.current;
      if (!element || prefersReducedMotion()) return;
      state.current = Flip.getState(element.querySelectorAll('[data-flip-id]'));
    },
  };
}
