import type { OrderStatus } from '../generated/prisma/enums.ts';

/** One order that is not finished yet, as the API sends it. */
export type OpenOrder = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  placedAt: string;
  items: { id: string; name: string; contents: string | null; quantity: number; note: string | null }[];
};

/** `now` is the server's clock, because a tablet's own clock can be wrong. */
export type OpenOrders = { now: string; orders: OpenOrder[] };

export const LATE_MINUTES = 10;

/** Whole minutes since the order was placed, never below zero. */
export const minutesWaited = (placedAt: string, now: number) =>
  Math.max(0, Math.floor((now - Date.parse(placedAt)) / 60_000));

/** "Late" is a word, not only a colour. */
export function waitingText(minutes: number) {
  const time = minutes < 1 ? 'Just now' : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return minutes >= LATE_MINUTES ? `Late, ${time}` : time;
}
