import { act, render, screen } from '@testing-library/react';
import InitLoader from './InitLoader';

describe('InitLoader', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const progress = () => Number(screen.getByRole('progressbar', { hidden: true }).getAttribute('aria-valuenow'));

  it('fills the bar while loading and starts over once it is full', () => {
    render(<InitLoader loading />);

    act(() => vi.advanceTimersByTime(100 * 120));
    expect(progress()).toBe(100);

    act(() => vi.advanceTimersByTime(120));
    expect(progress()).toBe(0);

    act(() => vi.advanceTimersByTime(5 * 120));
    expect(progress()).toBe(5);
  });

  it('empties the bar when loading ends', () => {
    const { rerender } = render(<InitLoader loading />);
    act(() => vi.advanceTimersByTime(30 * 120));

    rerender(<InitLoader loading={false} />);

    expect(progress()).toBe(0);
  });
});
