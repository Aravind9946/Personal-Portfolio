// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installMotionSetting, stubMotionSetting } from './test-media';
import { useTypewriter } from './typewriter';

installMotionSetting();

afterEach(() => {
  vi.useRealTimers();
  stubMotionSetting(true);
});

describe('useTypewriter', () => {
  it('types a character every 30 ms, then is done', () => {
    vi.useFakeTimers();
    stubMotionSetting(false);
    const { result } = renderHook(() => useTypewriter('ls stack', true));
    expect(result.current).toEqual({ typed: '', done: false });
    act(() => {
      vi.advanceTimersByTime(90);
    });
    expect(result.current.typed).toBe('ls ');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current).toEqual({ typed: 'ls stack', done: true });
  });

  it('shows the text at once with reduced motion or when not animating', () => {
    stubMotionSetting(true);
    expect(renderHook(() => useTypewriter('whoami', true)).result.current).toEqual({
      typed: 'whoami',
      done: true,
    });
    stubMotionSetting(false);
    expect(renderHook(() => useTypewriter('whoami', false)).result.current.done).toBe(true);
  });
});
