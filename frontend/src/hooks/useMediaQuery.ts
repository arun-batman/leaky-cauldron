import { useSyncExternalStore } from 'react';

/** True while the CSS media query matches; updates on rotation and resize. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** A screen taller than it is wide: phones and tablets held upright. */
export const PORTRAIT_QUERY = '(orientation: portrait)';
