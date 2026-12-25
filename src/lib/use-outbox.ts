'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiError } from './api.ts';
import {
  browserOutbox,
  connectionAfter,
  isRefusal,
  sendOrder,
  syncOrders,
  waitingFor,
  type Connection,
  type Placed,
  type WaitingOrder,
} from './outbox.ts';

const RETRY_MS = 10_000;

/** One sender at a time, across every tab. Otherwise a second tab could resend an order still being placed. */
const alone = <T>(work: () => Promise<T>) => navigator.locks.request('outbox', work);

/** Keeps every order in the browser until the server confirms it, and sends the waiting ones. */
export function useOutbox(branchId: string) {
  const [waiting, setWaiting] = useState<WaitingOrder[]>([]);
  const [connection, setConnection] = useState<Connection>('ok');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mounted = useRef(false);

  const refresh = useCallback(async () => setWaiting(await waitingFor(browserOutbox, branchId)), [branchId]);

  const sync = useCallback(async () => {
    try {
      await refresh();
      const send = async (order: WaitingOrder) => {
        await refresh(); // so the banner counts down
        return sendOrder(order, true);
      };
      setConnection(await alone(() => syncOrders(browserOutbox, branchId, send)));
      await refresh();
    } catch (error) {
      console.error('The waiting orders could not be read.', error);
    }
    clearTimeout(timer.current);
    if (mounted.current) timer.current = setTimeout(sync, RETRY_MS);
  }, [branchId, refresh]);

  useEffect(() => {
    mounted.current = true;
    // Asks the browser not to delete our data when the device runs low on space.
    navigator.storage?.persist?.().catch(() => {});
    sync();
    // Only a hint to try sooner. Whether we are offline is decided by the request.
    window.addEventListener('online', sync);
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
      window.removeEventListener('online', sync);
    };
  }, [sync]);

  /**
   * Returns what the server saved, or nothing if the order is now waiting. Throws an ApiError if the
   * server refused it, and any other error if this device could not save it. Then it was never sent.
   */
  const place = useCallback(
    async (order: WaitingOrder): Promise<Placed | undefined> => {
      // Older orders are still waiting, so this one joins the queue instead of making the customer wait.
      if (waiting.some(({ problem }) => !problem)) {
        await browserOutbox.save(order);
        sync();
        return undefined;
      }
      return alone(async () => {
        await browserOutbox.save(order);
        try {
          const saved = await sendOrder(order, false);
          // If this fails, the order is sent once more and the server answers with the same one.
          await browserOutbox.settle(order).catch(() => {});
          return saved;
        } catch (error) {
          const failure = error as ApiError;
          if (isRefusal(failure)) {
            await browserOutbox.settle(order);
            throw failure;
          }
          setConnection(connectionAfter(failure));
          await refresh().catch(() => {});
          return undefined;
        }
      });
    },
    [waiting, sync, refresh],
  );

  /** Saves the order again, with a new status or without its old problem, and sends it. */
  const resend = useCallback(
    async ({ problem, isSaved, ...order }: WaitingOrder) => {
      await browserOutbox.save(order);
      sync();
    },
    [sync],
  );

  const dismiss = useCallback(
    async (order: WaitingOrder) => {
      await browserOutbox.settle(order);
      sync();
    },
    [sync],
  );

  return { waiting, connection, place, resend, dismiss };
}
