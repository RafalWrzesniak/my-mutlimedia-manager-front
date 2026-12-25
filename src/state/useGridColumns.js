import { useEffect, useState } from 'react';

// How many columns a CSS grid shows now: the browser lists one size per track in the computed
// `grid-template-columns`, also for `repeat(auto-fill, ...)`.
export function columnsOf(element) {
  const tracks = getComputedStyle(element).gridTemplateColumns;
  if (!tracks || tracks === 'none') return undefined;
  return tracks.trim().split(/\s+/).length;
}

// The number of columns of the grid the returned ref is put on, updated when its width changes
// (window resized, details panel opened or closed). Undefined until measured, and where the
// browser cannot measure (tests without layout).
export function useGridColumns() {
  const [element, setElement] = useState(null);
  const [columns, setColumns] = useState();

  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => setColumns(columnsOf(element));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return [setElement, columns];
}
