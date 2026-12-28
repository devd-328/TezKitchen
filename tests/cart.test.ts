import { expect, test } from 'vitest';
import { addToCart, cartTotal, cashChange, changeQuantity, countPieces, setNote, type CartLine } from '../src/lib/cart.ts';

const line = (itemId: string, quantity = 1, note = ''): CartLine => ({ itemId, note, quantity });
const prices = new Map([['crispy', 550], ['fries', 250], ['solo', 850]]);

test('tapping an item twice makes one line of 2', () => {
  expect(addToCart([line('crispy')], line('crispy'))).toEqual([line('crispy', 2)]);
});

test('a burger with a note and one without stay as separate lines', () => {
  const lines = addToCart([line('crispy', 1, 'No onions')], line('crispy'));
  expect(lines).toEqual([line('crispy', 1, 'No onions'), line('crispy')]);
});

test('a note is trimmed and cut at 100 characters, in English or Urdu', () => {
  expect(setNote([line('crispy')], line('crispy'), '  پیاز کے بغیر ')).toEqual([line('crispy', 1, 'پیاز کے بغیر')]);
  expect(setNote([line('crispy')], line('crispy'), 'a'.repeat(150))[0]?.note).toHaveLength(100);
});

test('lines that become the same are joined, and saving an unchanged note changes nothing', () => {
  const lines = [line('crispy', 2), line('crispy', 1, 'No onions')];
  expect(setNote(lines, line('crispy', 1, 'No onions'), '')).toEqual([line('crispy', 3)]);
  expect(setNote(lines, line('crispy', 1, 'No onions'), 'No onions')).toEqual(lines);
});

test('removing the last one removes the line, and a line stops at 99', () => {
  expect(changeQuantity([line('crispy'), line('fries')], line('crispy'), -1)).toEqual([line('fries')]);
  expect(changeQuantity([line('fries', 99)], line('fries', 99), 1)).toEqual([line('fries', 99)]);
});

test('the total is right for several items and quantities, and a deal has one price', () => {
  const lines = [line('crispy', 2), line('crispy', 1, 'No mayo'), line('fries', 3), line('solo')];
  expect(countPieces(lines)).toBe(7);
  expect(cartTotal(lines, prices)).toBe(2 * 550 + 550 + 3 * 250 + 850);
});

test('the change is what is left of the cash, and too little cash is never shown as change', () => {
  expect(cashChange(1000, 800)).toEqual({ label: 'Change', amount: 200 });
  expect(cashChange(800, 800)).toEqual({ label: 'Change', amount: 0 });
  expect(cashChange(500, 800)).toEqual({ label: 'Still to pay', amount: 300 });
});
