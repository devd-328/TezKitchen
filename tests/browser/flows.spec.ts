import { expect, test, type Browser, type Page } from '@playwright/test';

/** Opens the app as one person, in a browser of their own. */
async function logIn(browser: Browser, name: string) {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/login');
  await page.getByLabel('Email').fill(`${name}@tezkitchen.example`);
  await page.getByLabel('Password').fill('only-for-tests');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
  return page;
}

async function openCounter(browser: Browser, counter: 'A' | 'B') {
  const page = await logIn(browser, 'sana');
  await page.getByRole('button', { name: `${counter} Orders like` }).click();
  await expect(tile(page, 'Crispy Burger')).toBeVisible();
  return page;
}

const tile = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name: new RegExp(`^${name}`) });
const ticket = (page: Page, number: string) => page.getByRole('article').filter({ hasText: number });
const place = (page: Page) => page.getByRole('button', { name: 'Place order' }).click();

test('an order goes from the counter to the kitchen and back, until it is collected', async ({ browser }) => {
  const kitchen = await logIn(browser, 'imran');
  await expect(kitchen.getByText('No orders waiting.')).toBeVisible();

  const counter = await openCounter(browser, 'A');
  await tile(counter, 'Crispy Burger').click();
  await tile(counter, 'Fries').click();
  await counter.getByRole('button', { name: 'Add note for Crispy Burger' }).click();
  await counter.getByLabel('Note for the kitchen').fill('پیاز نہیں');
  await counter.getByRole('button', { name: 'Save' }).click();
  await place(counter);
  await expect(counter.getByText('A-001 placed')).toBeVisible();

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
