import type { Role } from '../generated/prisma/enums.ts';

/** The screen each role lands on after logging in. */
export const HOME: Record<Role, string> = {
  CASHIER: '/counter',
  KITCHEN: '/kitchen',
  MANAGER: '/manager',
  HEAD_OFFICE: '/head-office',
};
