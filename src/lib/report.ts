import type { OrderStatus } from '../generated/prisma/enums.ts';

/** One sales day of a branch, as the API sends it. */
export type DailyReport = {
  /** The sales day, such as "2026-12-25" */
  date: string;
  isToday: boolean;
  sales: number;
  orderCount: number;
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

/** "2026-12-25" becomes "Fri, Dec 25". */
export const dayText = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** The time on a clock in Pakistan, whatever the device is set to. */
export const timeText = (time: string) =>
  new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });
