import { expect, type Browser, type Page } from '@playwright/test';

/** Opens the app as one person, in a browser of their own. */
export async function logIn(browser: Browser, name: string, prepare?: (page: Page) => Promise<void>) {
  const page = await (await browser.newContext()).newPage();
  await prepare?.(page);
  await page.goto('/login');
  await page.getByLabel('Email').fill(`${name}@tezkitchen.example`);
  await page.getByLabel('Password').fill('only-for-tests');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
  return page;
}

export async function openCounter(browser: Browser, counter: 'A' | 'B') {
  const page = await logIn(browser, 'sana');
  await page.getByRole('button', { name: `${counter} Orders like` }).click();
  await expect(tile(page, 'Crispy Burger')).toBeVisible();
  return page;
}

export const tile = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name: new RegExp(`^${name}`) });
export const ticket = (page: Page, number: string) => page.getByRole('article').filter({ hasText: number });
export const place = (page: Page) => page.getByRole('button', { name: 'Place order' }).click();
