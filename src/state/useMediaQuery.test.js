import { act, renderHook } from '@testing-library/react';
import { useMediaQuery } from './useMediaQuery';

function fakeMatchMedia(initial) {
  const listeners = new Set();
  const state = { matches: initial };
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    get matches() {
      return state.matches;
    },
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  }));
  return {
    listeners,
    change(matches) {
      state.matches = matches;
      listeners.forEach((listener) => listener());
    },
  };
}

describe('useMediaQuery', () => {
  afterEach(() => vi.restoreAllMocks());

  it('follows the media query when the window is resized', () => {
    const media = fakeMatchMedia(true);
    const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 601px)'));
    expect(result.current).toBe(true);

    act(() => media.change(false));
    expect(result.current).toBe(false);

    unmount();
    expect(media.listeners.size).toBe(0);
  });
});
