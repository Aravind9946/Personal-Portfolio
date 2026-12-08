/**
 * Page motion (DESIGN.md §3.9, docs/PLAN.md §8). Lenis smooth scroll drives ScrollTrigger; every
 * effect runs inside `gsap.matchMedia()` with a reduced-motion branch, and everything is reverted
 * before Astro swaps the page.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { formatCount, parseCountTarget } from './count';
import { motionOk, motionReduced } from './env';

gsap.registerPlugin(ScrollTrigger);

let stop: (() => void) | null = null;

const all = <T extends Element = HTMLElement>(selector: string) => gsap.utils.toArray<T>(selector);

/** Horizon arc: rises on load, breathes, dims as you scroll past the hero. */
function horizon() {
  const arc = document.querySelector<HTMLElement>('[data-horizon]');
  if (!arc) return;
  gsap.from(arc, { y: 40, opacity: 0, duration: 1.2, ease: 'power2.out' });
  gsap.fromTo(
    arc,
    { '--horizon-glow': '30%' },
    { '--horizon-glow': '42%', duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 },
  );
  const hero = arc.closest('section');
  if (hero && arc.parentElement) {
    gsap.to(arc.parentElement, {
      opacity: 0.3,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }
}

/** Reveal on scroll: fade + 24 px rise, 600 ms, 60 ms stagger (reduced: 200 ms fade). */
function reveal(reduced: boolean) {
  const targets = all('[data-reveal]');
  if (!targets.length) return;
  gsap.set(targets, reduced ? { opacity: 0 } : { opacity: 0, y: 24 });
  ScrollTrigger.batch(targets, {
    start: 'top 88%',
    once: true,
    onEnter: (batch) =>
      gsap.to(
        batch,
        reduced
          ? { opacity: 1, duration: 0.2 }
          : { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'power2.out' },
      ),
  });
}

/** Timeline rail draws itself as you scroll; dots pop when reached. */
function timelines() {
  for (const timeline of all('[data-timeline]')) {
    const rail = timeline.querySelector('[data-timeline-rail]');
    if (rail) {
      gsap.fromTo(
        rail,
        { scaleY: 0 },
        {
          scaleY: 1,
          transformOrigin: 'top center',
          ease: 'none',
          scrollTrigger: { trigger: timeline, start: 'top 75%', end: 'bottom 60%', scrub: true },
        },
      );
    }
    for (const dot of timeline.querySelectorAll('[data-timeline-dot]')) {
      gsap.from(dot, {
        scale: 0,
        duration: 0.4,
        ease: 'back.out(2)',
        scrollTrigger: { trigger: dot, start: 'top 75%', toggleActions: 'play none none reverse' },
      });
    }
  }
}

/** Skill rows drift in opposite directions, forever; hovering a row pauses it. */
function marquees() {
  for (const row of all('[data-marquee]')) {
    const track = row.querySelector<HTMLElement>('[data-marquee-track]');
    if (!track) continue;
    const toLeft = row.dataset.marquee !== 'right';
    const duration = Math.max(20, track.scrollWidth / 2 / 40); // ~40 px a second
    const tween = gsap.fromTo(
      track,
      { xPercent: toLeft ? 0 : -50 },
      { xPercent: toLeft ? -50 : 0, duration, ease: 'none', repeat: -1 },
    );
    row.addEventListener('mouseenter', () => tween.pause());
    row.addEventListener('mouseleave', () => tween.play());
  }
}

/** "Right now:" word rolls to the next one every ~2.2 s. */
function rotatingWords() {
  for (const holder of all('[data-rotating-words]')) {
    const word = holder.querySelector<HTMLElement>('[data-rotating-word]');
    const words = JSON.parse(holder.dataset.rotatingWords ?? '[]') as string[];
    if (!word || words.length < 2) continue;
    let index = 0;
    const timeline = gsap.timeline({ repeat: -1, repeatDelay: 1.8 });
    timeline
      .to(word, { yPercent: -100, opacity: 0, duration: 0.35, ease: 'power2.in' })
      .add(() => {
        index = (index + 1) % words.length;
        word.textContent = words[index] ?? '';
      })
      .fromTo(
        word,
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.35, ease: 'power2.out' },
      );
    timeline.delay(1.8);
  }
}

/** Hero numbers count up the first time they are seen. */
function countUp() {
  for (const number of all('[data-count-to]')) {
    const target = parseCountTarget(number.dataset.countTo ?? '');
    if (!target) continue;
    const counter = { value: 0 };
    number.textContent = formatCount(0, target.decimals);
    gsap.to(counter, {
      value: target.value,
      duration: 1.4,
      ease: 'power2.out',
      scrollTrigger: { trigger: number, start: 'top 90%', once: true },
      onUpdate: () => {
        number.textContent = formatCount(counter.value, target.decimals);
      },
      onComplete: () => {
        number.textContent = number.dataset.countTo ?? '';
      },
    });
  }
}

/** Cursor halo: cards with `data-halo` get a soft light that follows the pointer. */
function cursorHalo() {
  const onMove = (event: PointerEvent) => {
    const card = (event.target as Element | null)?.closest<HTMLElement>('[data-halo]');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - box.left}px`);
    card.style.setProperty('--my', `${event.clientY - box.top}px`);
  };
  document.addEventListener('pointermove', onMove, { passive: true });
  return () => document.removeEventListener('pointermove', onMove);
}

/** Smooth scrolling; anchor links glide and stop below the sticky nav. Paused while the menu is open. */
function smoothScroll() {
  const lenis = new Lenis({ autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  // Same-page links glide (Astro's router would jump): handled before the router sees the click.
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    const href = link?.getAttribute('href');
    if (!link || !href || href === '#main') return; // the skip link keeps native focus behaviour
    const target = href === '#top' ? 0 : document.getElementById(href.slice(1));
    if (target === null) return;
    event.preventDefault();
    // Sections keep the nav's height as CSS scroll-margin, which Lenis honours. `force`: a link in
    // the phone menu is clicked while scrolling is paused for the open menu.
    lenis.scrollTo(target, { force: true });
    history.pushState(history.state, '', href);
  };
  document.addEventListener('click', onClick, true);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  const onMenu = (event: Event) => {
    if ((event as CustomEvent<{ open: boolean }>).detail.open) lenis.stop();
    else lenis.start();
  };
  document.addEventListener('site-menu:toggle', onMenu);
  return () => {
    document.removeEventListener('site-menu:toggle', onMenu);
    document.removeEventListener('click', onClick, true);
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

/** Nav: scroll-progress bar and the active link following the section in view (both modes). */
function navTracking() {
  const bar = document.querySelector('[data-scroll-progress]');
  if (bar) {
    gsap.fromTo(
      bar,
      { scaleX: 0 },
      {
        scaleX: 1,
        transformOrigin: 'left center',
        ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: true },
      },
    );
  }
  const links = all<HTMLAnchorElement>('[data-nav-link]');
  const setActive = (href: string) => {
    for (const link of links) {
      if (link.getAttribute('href') === href) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  const hrefs = [...new Set(links.map((link) => link.getAttribute('href') ?? ''))];
  for (const href of hrefs) {
    const target =
      href === '#top'
        ? document.querySelector('main > section')
        : href.startsWith('#')
          ? document.getElementById(href.slice(1))
          : null;
    if (!target) continue;
    ScrollTrigger.create({
      trigger: target,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle: (self) => {
        if (self.isActive) setActive(href);
      },
    });
  }
}

export function startMotion() {
  stopMotion();
  const media = gsap.matchMedia();
  media.add({ motion: motionOk, reduced: motionReduced }, (context) => {
    if (context.conditions?.motion) {
      const cleanups = [smoothScroll(), cursorHalo()];
      horizon();
      reveal(false);
      timelines();
      marquees();
      rotatingWords();
      countUp();
      return () => cleanups.forEach((cleanup) => cleanup());
    }
    reveal(true);
    return undefined;
  });
  const always = gsap.context(navTracking);
  // Fonts and images can move sections after load; re-measure once everything is in.
  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh, { once: true });
  stop = () => {
    window.removeEventListener('load', refresh);
    always.revert();
    media.revert();
  };
}

export function stopMotion() {
  stop?.();
  stop = null;
}
