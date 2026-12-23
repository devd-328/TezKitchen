import type { Category } from '../generated/prisma/enums.ts';

/** One menu item as the API sends it. */
export type MenuEntry = {
  id: string;
  name: string;
  category: Category;
  price: number;
  contents: string | null;
  isAvailable: boolean;
};

export const CATEGORIES: [id: Category, name: string][] = [
  ['BURGERS', 'Burgers'],
  ['CHICKEN', 'Chicken'],
  ['SIDES', 'Sides'],
  ['DEALS', 'Deals'],
];

/** 1250 becomes "Rs 1,250". */
export const rupees = (amount: number) => `Rs ${amount.toLocaleString('en-US')}`;
