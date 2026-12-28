import { expect, test, type Page } from '@playwright/test';
import { logIn, openCounter, place, ticket, tile } from './people.ts';

/** Taps Print and returns what would be on the paper. */
async function printReceipt(page: Page) {
  await page.evaluate(() => (window.print = () => document.body.setAttribute('data-printed', '')));
  await page.getByRole('button', { name: 'Print receipt' }).click();
  await expect(page.locator('body[data-printed]')).toHaveCount(1);
  await page.emulateMedia({ media: 'print' });
  // Only what is visible, so this fails if the rest of the screen would be printed too.
  const paper = await page.locator('body').innerText();
  await page.emulateMedia({ media: null });
  return paper.replace(/\s+/g, ' ').trim();
}

test('an order goes from the counter to the kitchen and back, until it is collected', async ({ browser }) => {
  const kitchen = await logIn(browser, 'imran');
  await expect(kitchen.getByText('No orders waiting.')).toBeVisible();

  const counter = await openCounter(browser, 'A');
  await tile(counter, 'Crispy Burger').click();
  await tile(counter, 'Fries').click();
  await counter.getByRole('button', { name: 'Add note for Crispy Burger' }).click();
  await counter.getByLabel('Note for the kitchen').fill('پیاز نہیں');
  await counter.getByRole('button', { name: 'Save' }).click();
  await counter.getByLabel('Cash received').fill('500');
  await expect(counter.getByText('Still to pay Rs 300')).toBeVisible();
  await expect(counter.getByRole('button', { name: 'Place order' })).toBeDisabled();
  await counter.getByLabel('Cash received').fill('1000');
  await expect(counter.getByText('Change Rs 200')).toBeVisible();
  await place(counter);
  await expect(counter.getByText('A-001 placed')).toBeVisible();
  await expect(counter.getByText('Change Rs 200')).toBeVisible();
  expect(await printReceipt(counter)).toMatch(
    /^TezKitchen Lahore.* A-001 .+ Cashier: Sana.* 1 × Crispy Burger Rs 550 1 × Fries Rs 250 Total Rs 800 Paid by Cash Cash received Rs 1,000 Change Rs 200$/,
  );

  // Nobody refreshes the kitchen screen.
  const cooking = ticket(kitchen, 'A-001');
  await expect(cooking).toContainText('پیاز نہیں', { timeout: 10_000 });
  await cooking.getByRole('button', { name: 'Start preparing' }).click();
  await cooking.getByRole('button', { name: 'Mark ready' }).click();
  await expect(kitchen.getByRole('region', { name: 'Ready for pickup' })).toContainText('A-001');

  await counter.getByRole('button', { name: 'Open orders' }).click();
  await ticket(counter, 'A-001').getByRole('button', { name: 'Mark collected' }).click();
  await expect(ticket(counter, 'A-001')).toHaveCount(0);
  await expect(kitchen.getByText('A-001')).toHaveCount(0, { timeout: 10_000 });

  const manager = await logIn(browser, 'bilal');
  await expect(manager.getByRole('heading', { name: 'Sales today' }).locator('..')).toContainText('Rs 800');
});

test('orders taken with the network off survive a refresh and sync once', async ({ browser }) => {
  const counter = await openCounter(browser, 'B');
  await counter.waitForFunction(async () => (await caches.match('/counter')) !== undefined);
  await counter.context().setOffline(true);

  for (const [index, item] of ['Water', 'Soft Drink', 'Fries'].entries()) {
    await tile(counter, item).click();
    await place(counter);
    await expect(counter.getByText(`B-00${index + 1} saved on this device`)).toBeVisible();
  }
  expect(await printReceipt(counter)).toContain('B-003');
  await expect(counter.getByText('Offline. 3 orders waiting to sync.')).toBeVisible();

  await counter.reload();
  await expect(counter.getByText('Offline. 3 orders waiting to sync.')).toBeVisible();
  await expect(tile(counter, 'Crispy Burger')).toBeVisible();

  await counter.getByRole('button', { name: 'Open orders' }).click();
  await ticket(counter, 'B-001').getByRole('button', { name: 'Mark collected' }).click();
  await ticket(counter, 'B-002').getByRole('button', { name: 'Cancel order' }).click();
  await ticket(counter, 'B-002').getByRole('button', { name: 'Yes, cancel' }).click();
  await expect(ticket(counter, 'B-002')).toContainText('Cancelled. Not sent yet.');

  await counter.context().setOffline(false);
  await expect(counter.getByText('waiting to sync')).toHaveCount(0, { timeout: 20_000 });

  // Only the unfinished order reaches the kitchen, once.
  const kitchen = await logIn(browser, 'imran');
  await expect(ticket(kitchen, 'B-003')).toHaveCount(1);
  await expect(kitchen.getByRole('article')).toHaveCount(1);

  // Water and fries were sold, the cancelled drink was not. Rs 800 came from the first test.
  const manager = await logIn(browser, 'bilal');
  await expect(manager.getByRole('heading', { name: 'Sales today' }).locator('..')).toContainText(`Rs ${(800 + 80 + 250).toLocaleString('en-US')}`);
});
