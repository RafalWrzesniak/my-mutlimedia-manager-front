import { useCallback, useSyncExternalStore } from 'react';

export const DESKTOP_QUERY = '(min-width: 601px)';
// Phones and tablets: the lists live in a drawer behind the menu button instead of a sidebar.
export const LIST_DRAWER_QUERY = '(max-width: 1023px)';

export function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', onChange);
      return () => mediaQuery.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

export function useIsDesktop() {
  return useMediaQuery(DESKTOP_QUERY);
}

export function useHasListDrawer() {
  return useMediaQuery(LIST_DRAWER_QUERY);
}
