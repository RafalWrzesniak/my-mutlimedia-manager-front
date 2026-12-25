import { act, renderHook } from '@testing-library/react';
import { columnsOf, useGridColumns } from './useGridColumns';

// jsdom has no layout, so the computed tracks are what the element says in `data-tracks`.
const gridWith = (tracks) => {
  const element = document.createElement('div');
  element.dataset.tracks = tracks;
  return element;
};

beforeEach(() => {
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => ({ gridTemplateColumns: element.dataset.tracks ?? 'none' }));
});

afterEach(() => vi.restoreAllMocks());

describe('columnsOf', () => {
  it('counts the tracks the browser computed', () => {
    expect(columnsOf(gridWith('158px 158px 158px'))).toBe(3);
  });

  it('is unknown where there is no grid', () => {
    expect(columnsOf(document.createElement('div'))).toBeUndefined();
  });
});

describe('useGridColumns', () => {
  let observed;

  beforeEach(() => {
    observed = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback) { this.callback = callback; }
      observe(element) { observed.push({ element, resize: this.callback }); }
      disconnect() { observed = observed.filter((entry) => entry.resize !== this.callback); }
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('measures the grid and measures it again when its width changes', () => {
    const grid = gridWith('158px 158px 158px 158px 158px 158px 158px 158px 158px 158px');
    const { result } = renderHook(() => useGridColumns());

    act(() => result.current[0](grid));
    expect(result.current[1]).toBe(10);

    // The details panel takes room: three columns fewer.
    grid.dataset.tracks = '158px 158px 158px 158px 158px 158px 158px';
    act(() => observed[0].resize());
    expect(result.current[1]).toBe(7);
  });

  it('stops watching a grid that is gone', () => {
    const { result } = renderHook(() => useGridColumns());
    act(() => result.current[0](gridWith('158px')));

    act(() => result.current[0](null));

    expect(observed).toHaveLength(0);
  });
});
