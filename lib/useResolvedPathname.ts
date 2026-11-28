'use client';

import { useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

/**
 * lib/useResolvedPathname.ts
 *
 * On a first load of `/` the production prerender gives `usePathname()` an
 * empty value, so path-dependent chrome (the homepage FAB and footer variant)
 * renders as if it were on an inner page until the next navigation. Fall back
 * to the browser path once hydrated; `usePathname()` still owns navigation.
 */
const subscribe = () => () => {};
const getBrowserPathname = () => window.location.pathname;
const getServerPathname = () => null;

export function useResolvedPathname(): string | null {
  const pathname = usePathname();
  const browserPathname = useSyncExternalStore(
    subscribe,
    getBrowserPathname,
    getServerPathname
  );

  return pathname || browserPathname;
}
