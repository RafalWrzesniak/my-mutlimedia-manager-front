import { renderHook } from '@testing-library/react';
import { useCloseOnBack } from './useCloseOnBack';

function popState(state) {
  window.dispatchEvent(new PopStateEvent('popstate', { state }));
}

describe('useCloseOnBack', () => {
  afterEach(() => vi.restoreAllMocks());

  it('adds a history entry while open and closes on back', () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const onClose = vi.fn();
    renderHook(() => useCloseOnBack(true, onClose));

    expect(pushState).toHaveBeenCalledTimes(1);
    popState(null);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does nothing while closed', () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const onClose = vi.fn();
    renderHook(() => useCloseOnBack(false, onClose));

    popState(null);
    expect(pushState).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('removes its history entry when closed in the app', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const { rerender } = renderHook(({ open }) => useCloseOnBack(open, vi.fn()), { initialProps: { open: true } });

    rerender({ open: false });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('does not go back again after the user went back', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const { rerender } = renderHook(({ open }) => useCloseOnBack(open, vi.fn()), { initialProps: { open: true } });

    popState(null);
    rerender({ open: false });
    expect(back).not.toHaveBeenCalled();
  });
});
