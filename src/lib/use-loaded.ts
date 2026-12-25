'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { callApi } from './api.ts';
import { listen } from './live.ts';

const RELOAD_MS = 30_000;

/** Loads something from the API and keeps it fresh while the page is being looked at. */
export function useLoaded<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const newest = useRef(0);

  const reload = useCallback(async () => {
    // Only the newest request may change the screen, so a slow older answer can't bring back old numbers.
    const mine = ++newest.current;
    try {
      const answer = await callApi<T>(path);
      if (mine !== newest.current) return;
      setData(answer);
      setError('');
    } catch (failure) {
      if (mine === newest.current) setError((failure as Error).message);
    }
  }, [path]);

  useEffect(() => {
    const follow = () => {
      if (!document.hidden) reload();
    };
    reload();
    const timer = setInterval(follow, RELOAD_MS);
    document.addEventListener('visibilitychange', follow);
    // Any change may matter: an order moves sales and stock, and the menu has a page of its own.
    const unlisten = listen(follow);
    return () => {
      unlisten();
      newest.current++;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', follow);
    };
  }, [reload]);

  return { data, error, reload };
}
