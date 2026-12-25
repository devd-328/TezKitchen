import type { OrderStatus, Role } from '../generated/prisma/enums.ts';

export const STATUS_NAME: Record<OrderStatus, string> = {
  NEW: 'New',
  PREPARING: 'Preparing',
  READY: 'Ready',
  COLLECTED: 'Collected',
  CANCELLED: 'Cancelled',
};

/** The only moves allowed: which status an order must come from, and who may do it. */
export const STEPS: Partial<Record<OrderStatus, { from: OrderStatus; roles: Role[] }>> = {
  PREPARING: { from: 'NEW', roles: ['KITCHEN'] },
  READY: { from: 'PREPARING', roles: ['KITCHEN'] },
  COLLECTED: { from: 'READY', roles: ['CASHIER', 'MANAGER'] },
  CANCELLED: { from: 'NEW', roles: ['CASHIER', 'MANAGER'] },
};
