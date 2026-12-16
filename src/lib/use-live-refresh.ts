'use client';

import { useEffect, useRef } from 'react';

/**
 * Poll a refresh function while the page is open. Also refreshes immediately
 * when the tab becomes visible or receives focus, so returning to the admin
 * portal shows fresh numbers without waiting for the next interval.
 */
export function useLiveRefresh(refresh: () => void | Promise<void>, intervalMs = 10000) {
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    const tick = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void refreshRef.current();
    };

    const timer = window.setInterval(tick, intervalMs);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') tick();
    };
    const onFocus = () => tick();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
    };
  }, [intervalMs]);
}
