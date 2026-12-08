/**
 * Pretends the visitor's motion setting is reduced or not (jsdom has no matchMedia). GSAP reads
 * matchMedia when it loads, so tests install it with `vi.hoisted(installMotionSetting)`.
 */
const setting = { reduced: true };

export function stubMotionSetting(reduced: boolean) {
  setting.reduced = reduced;
}

export function installMotionSetting() {
  const matchMedia = (query: string) => {
    const matches = query.includes('no-preference')
      ? !setting.reduced
      : query.includes(': reduce')
        ? setting.reduced
        : false;
    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    };
  };
  // Lenis watches the page size; jsdom has no ResizeObserver.
  if (!('ResizeObserver' in window)) {
    Object.defineProperty(window, 'ResizeObserver', {
      configurable: true,
      writable: true,
      value: class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    });
  }
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: matchMedia,
  });
}
