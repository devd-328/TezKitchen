import { salesDay } from './sales-day.ts';

/** 14 at counter A becomes "A-014". */
export const orderNumber = (code: string, count: number) => `${code}-${String(count).padStart(3, '0')}`;

type Saved = { day: string; last: number };

/**
 * The next number for a counter. The browser remembers the last one it used, and the server sends the
 * last one it has, so numbers carry on even if this browser's data was cleared.
 */
export function nextCount(saved: Saved | null, serverLast: number, now: Date) {
  const localLast = saved?.day === salesDay(now) ? saved.last : 0;
  return Math.max(localLast, serverLast) + 1;
}
