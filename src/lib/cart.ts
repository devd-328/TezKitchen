/** One line of the order being built. An item and its note together identify a line. */
export type CartLine = { itemId: string; note: string; quantity: number };

export const MAX_QUANTITY = 99;
export const MAX_NOTE = 100;

export const sameLine = (a: Omit<CartLine, 'quantity'>, b: Omit<CartLine, 'quantity'>) =>
  a.itemId === b.itemId && a.note === b.note;

/** Adds to the matching line, or makes a new one. A plain burger never joins a "No onions" burger. */
export function addToCart(lines: CartLine[], added: CartLine): CartLine[] {
  if (!lines.some((line) => sameLine(line, added))) return [...lines, added];
  return lines.map((line) =>
    sameLine(line, added) ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + added.quantity) } : line,
  );
}

/** Taking away the last one removes the line. */
export const changeQuantity = (lines: CartLine[], target: CartLine, by: number) =>
  lines
    .map((line) => (sameLine(line, target) ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + by) } : line))
    .filter((line) => line.quantity > 0);

/** Changes a line's note. If that makes it the same as another line, the two become one. */
export function setNote(lines: CartLine[], target: CartLine, text: string): CartLine[] {
  const changed = { ...target, note: text.trim().slice(0, MAX_NOTE) };
  if (lines.some((line) => !sameLine(line, target) && sameLine(line, changed))) {
    return addToCart(lines.filter((line) => !sameLine(line, target)), changed);
  }
  return lines.map((line) => (sameLine(line, target) ? changed : line));
}

export const countPieces = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.quantity, 0);

export const cartTotal = (lines: CartLine[], prices: Map<string, number>) =>
  lines.reduce((sum, line) => sum + (prices.get(line.itemId) ?? 0) * line.quantity, 0);

/** What the customer gets back, or still has to pay. */
export const cashChange = (cash: number, total: number) =>
  cash < total ? { label: 'Still to pay', amount: total - cash } : { label: 'Change', amount: cash - total };
