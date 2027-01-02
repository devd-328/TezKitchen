import { expect, test } from '@playwright/test';
import { logIn } from './people.ts';

test('a visitor sees the landing page, and someone who is logged in goes to their own screen', async ({ browser, page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Nothing is loaded before the visitor presses play, so a missing file would go unnoticed.
  const video = await page.getByLabel('Demo of TezKitchen').getAttribute('src');
  expect((await page.request.head(video!)).ok()).toBe(true);
  // The picture people see when the link is shared. Its address names the live site, so only the path is tried here.
  const picture = await page.locator('meta[property="og:image"]').getAttribute('content');
  const { pathname, search } = new URL(picture!);
  expect((await page.request.get(pathname + search)).headers()['content-type']).toBe('image/png');
  await page.getByRole('banner').getByRole('link', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/login$/);

  const kitchen = await logIn(browser, 'imran');
  await kitchen.goto('/');
  await expect(kitchen).toHaveURL(/\/kitchen$/);
});

test('a visitor can run the pretend branch, and nothing is sent to the server', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => request.url().includes('/api/') && sent.push(request.url()));
  await page.goto('/');
  const counter = page.getByRole('region', { name: 'Counter' });
  const kitchen = page.getByRole('region', { name: 'Kitchen' });
  const buns = page.getByRole('region', { name: 'Stock' }).getByRole('listitem').filter({ hasText: 'Burger buns' });
  const placeOrder = counter.getByRole('button', { name: 'Place order' });
  // 40 in the sample data, and the order on the receipt took 2.
  await expect(buns).toContainText('38');

  await placeOrder.click();
  await expect(kitchen.getByRole('article')).toHaveCount(2);
  await expect(buns).toContainText('37');
  const first = kitchen.getByRole('article').filter({ hasText: 'A-014' });
  await first.getByRole('button', { name: 'Start preparing' }).click();
  await first.getByRole('button', { name: 'Mark ready' }).click();
  await kitchen.getByRole('button', { name: 'Mark A-014 collected' }).click();
  await expect(kitchen.getByText('A-014')).toHaveCount(0);

  // Offline, the order waits at the counter. The kitchen and the stock get it once, later.
  await counter.getByRole('switch', { name: 'Internet' }).click();
  await counter.getByRole('button', { name: /^Crispy Burger/ }).click();
  await placeOrder.click();
  await expect(counter.getByText('Offline. 1 order waiting to sync.')).toBeVisible();
  await expect(kitchen.getByRole('article')).toHaveCount(1);
  await expect(buns).toContainText('37');
  await counter.getByRole('switch', { name: 'Internet' }).click();
  await expect(kitchen.getByRole('article')).toHaveCount(2);
  await expect(buns).toContainText('36');

  // 18 fillets are left, so the 19th burger is refused.
  for (let burger = 0; burger < 19; burger++) await counter.getByRole('button', { name: /^Crispy Burger/ }).click();
  await placeOrder.click();
  await expect(counter.getByRole('status')).toContainText('Not enough chicken fillets');
  await expect(kitchen.getByRole('article')).toHaveCount(2);
  expect(sent).toEqual([]);
});
