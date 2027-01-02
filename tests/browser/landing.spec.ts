import { expect, test } from '@playwright/test';
import { logIn } from './people.ts';

test('a visitor sees the landing page, and someone who is logged in goes to their own screen', async ({ browser, page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Nothing is loaded before the visitor presses play, so a missing file would go unnoticed.
  const video = await page.getByLabel('Demo of TezKitchen').getAttribute('src');
  expect((await page.request.head(video!)).ok()).toBe(true);
  await page.getByRole('banner').getByRole('link', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/login$/);

  const kitchen = await logIn(browser, 'imran');
  await kitchen.goto('/');
  await expect(kitchen).toHaveURL(/\/kitchen$/);
});
