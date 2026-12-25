import type { Unit } from '../generated/prisma/enums.ts';

/** One ingredient in a branch, as the API sends it. */
export type StockRow = {
  ingredientId: string;
  name: string;
  unit: Unit;
  quantity: number;
  lowStockLevel: number;
};

/**
 * An alert is not saved anywhere: an ingredient has one for as long as this is true. So there is never
 * more than one, however many orders follow, and a delivery clears it.
 */
export const isLow = ({ quantity, lowStockLevel }: StockRow) => quantity <= lowStockLevel;

const UNIT: Record<Unit, string> = { GRAM: ' g', MILLILITRE: ' ml', PIECE: '' };

/** 5000 grams becomes "5,000 g", and 12 pieces becomes "12". */
export const amount = (quantity: number, unit: Unit) => quantity.toLocaleString('en-US') + UNIT[unit];

/** 1,000 kg or litres. More than that in one go is a typing mistake. */
export const MAX_CHANGE = 1_000_000;

export const isChange = (value: unknown): value is number =>
  Number.isInteger(value) && value !== 0 && Math.abs(value as number) <= MAX_CHANGE;

/** Reads "+20", "20" or "-3". Anything else is null. */
export function readChange(text: string) {
  const change = /^[+-]?\d+$/.test(text.trim()) ? Number(text) : null;
  return isChange(change) ? change : null;
}
