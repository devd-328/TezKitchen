import { expect, test } from 'vitest';
import { minutesWaited, waitingText } from '../src/lib/open-orders.ts';

test('waiting time turns into Late at 10 minutes', () => {
  const placed = '2026-12-25T10:00:00.000Z';
  const after = (seconds: number) => waitingText(minutesWaited(placed, Date.parse(placed) + seconds * 1000));
  expect([-5, 0, 59, 60, 599, 600, 3900].map(after)).toEqual([
    'Just now', 'Just now', 'Just now', '1 min', '9 min', 'Late, 10 min', 'Late, 1 h 5 min',
  ]);
});
