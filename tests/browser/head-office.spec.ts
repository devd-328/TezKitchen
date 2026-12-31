import { expect, test } from '@playwright/test';
import { logIn, openCounter, place, tile } from './people.ts';

test('head office sees a new sale of a branch, and has no way into the branch screens', async ({ browser }) => {
  const page = await logIn(browser, 'zara');
  await expect(page).toHaveURL(/\/head-office$/);
  const lahore = page.getByRole('row', { name: /^Lahore/ });
  await expect(page.getByRole('row', { name: /^Karachi/ })).toContainText('Rs 0');
  const salesIn = async () => Number((await lahore.getByRole('strong').first().innerText()).replace(/\D/g, ''));
  const before = await salesIn();

  const counter = await openCounter(browser, 'A');
  await tile(counter, 'Water').click();
  await place(counter);
  await expect(counter.getByText(/A-\d+ placed/)).toBeVisible();
  await page.reload();
  await expect.poll(salesIn).toBe(before + 80);

  for (const path of ['/manager', '/manager/stock', '/counter', '/kitchen']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/head-office$/);
  }
  const manager = await logIn(browser, 'bilal');
  await manager.goto('/head-office');
  await expect(manager).toHaveURL(/\/manager$/);
});
