import { useEffect, useState } from 'react';
import { prefersReducedMotion } from './env';

/**
 * Terminal typing (DESIGN.md §3.9): types `text` at ~30 ms a character, then reports `done` so the
 * output can print. Skipped (shown at once) when `animate` is false or motion is reduced.
 */
export function useTypewriter(text: string, animate: boolean, msPerChar = 30) {
  const instant = !animate || prefersReducedMotion();
  const [typed, setTyped] = useState(instant ? text : '');

  useEffect(() => {
    if (instant) {
      setTyped(text);
      return;
    }
    setTyped('');
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTyped(text.slice(0, index));
      if (index >= text.length) window.clearInterval(timer);
    }, msPerChar);
    return () => window.clearInterval(timer);
  }, [text, instant, msPerChar]);

  return { typed, done: typed === text };
}
