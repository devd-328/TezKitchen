'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OrderStatus } from '../generated/prisma/enums.ts';
import { ApiError, callApi } from './api.ts';
import { isLive, listen } from './live.ts';
import type { OpenOrder, OpenOrders } from './open-orders.ts';

/** Live messages start a reload at once. The timer only catches one that got lost. */
const LIVE_RELOAD_MS = 30_000;
const RELOAD_MS = 5_000;

/** Keeps the list of open orders fresh, and moves orders to their next status. */
export function useOpenOrders() {
  const [orders, setOrders] = useState<OpenOrder[]>();
  const [now, setNow] = useState(0);
  /** Why the last reload failed. The orders on screen may be out of date. */
  const [lost, setLost] = useState<ApiError>();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState<string[]>([]);
  const newest = useRef(0);
  const clockGap = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stop = useCallback(() => {
    newest.current++;
    clearTimeout(timer.current);
  }, []);

  const load = useCallback(async () => {
    stop();
    // Only the newest request may change the screen. A slow older answer could bring back an old status.
    const mine = newest.current;
    try {
      const data = await callApi<OpenOrders>('/orders');
      if (mine !== newest.current) return;
      clockGap.current = Date.parse(data.now) - Date.now();
      setOrders(data.orders);
      setLost(undefined);
    } catch (failure) {
      if (mine !== newest.current) return;
      setLost(failure as ApiError);
    }
    setNow(Date.now() + clockGap.current);
    timer.current = setTimeout(load, isLive() ? LIVE_RELOAD_MS : RELOAD_MS);
  }, [stop]);

  // A hidden tab stops asking, and catches up as soon as someone looks at it again.
  useEffect(() => {
    const follow = () => (document.hidden ? stop() : load());
    follow();
    document.addEventListener('visibilitychange', follow);
    return () => {
      document.removeEventListener('visibilitychange', follow);
      stop();
    };
  }, [load, stop]);

  useEffect(
    () =>
      listen((event) => {
        if (event !== 'menu:updated' && !document.hidden) load();
      }),
    [load],
  );

  const move = useCallback(
    async (order: OpenOrder, status: OrderStatus) => {
      setBusy((ids) => [...ids, order.id]);
      setProblem('');
      try {
        await callApi(`/orders/${order.id}/status`, { method: 'PATCH', body: { status } });
        setOrders((all) => all?.map((other) => (other.id === order.id ? { ...other, status } : other)));
      } catch (failure) {
        setProblem((failure as ApiError).message);
      }
      setBusy((ids) => ids.filter((id) => id !== order.id));
      load();
    },
    [load],
  );

  return { orders, now, lost, problem, busy, move, reload: load };
}
