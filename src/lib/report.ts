import type { OrderStatus } from '../generated/prisma/enums.ts';
import type { StockRow } from './stock.ts';

export type HourSales = { hour: number; sales: number };

/** One sales day of a branch, as the API sends it. */
export type DailyReport = {
  /** The sales day, such as "2026-12-25" */
  date: string;
  isToday: boolean;
  sales: number;
  /** The two parts of `sales` */
  cash: number;
  card: number;
  orderCount: number;
  /** Sales by hour since the sales day began at 5 am. Hours without sales are left out. */
  hours: HourSales[];
  best: { id: string; name: string; quantity: number }[];
  flagged: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    placedAt: string;
    total: number;
    /** What the same items cost on the menu now */
    menuTotal: number;
  }[];
};

/** One branch in the head office report. */
export type BranchDay = {
  id: string;
  name: string;
  sales: number;
  /** The two parts of `sales` */
  cash: number;
  card: number;
  orderCount: number;
  flaggedCount: number;
  /** What is low now, whichever day was asked for */
  low: StockRow[];
};

/** One sales day of every branch, best sales first. */
export type BranchesReport = { date: string; isToday: boolean; branches: BranchDay[] };

/** "2026-12-25" becomes "Fri, Dec 25". */
export const dayText = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** The time on a clock in Pakistan, whatever the device is set to. */
export const timeText = (time: string) =>
  new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });

/** Open from 12 pm to 3 am: 7 to 21 hours after the sales day began. */
const OPEN = { from: 7, to: 21 };

/** "12 pm" for the hour that starts 7 hours after 5 am. */
export function hourName(hour: number) {
  const clock = (hour + 5) % 24;
  return `${clock % 12 || 12} ${clock < 12 ? 'am' : 'pm'}`;
}

/**
 * The bars of the chart, in the order the night runs. Opening hours always show. Orders aren't blocked
 * outside them, so an hour with sales shows as well, and the bars always add up to the day's sales.
 */
export function hourBars(hours: HourSales[]): HourSales[] {
  const sales = new Map(hours.map((entry) => [entry.hour, entry.sales]));
  return Array.from({ length: 24 }, (_, hour) => ({ hour, sales: sales.get(hour) ?? 0 })).filter(
    ({ hour }) => (hour >= OPEN.from && hour <= OPEN.to) || sales.has(hour),
  );
}
