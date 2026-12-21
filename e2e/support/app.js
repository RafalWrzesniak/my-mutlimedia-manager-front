import { test as base, expect } from '@playwright/test';
import { fakeApi } from './fakeApi.js';
import { fakeCognito, fakeIdToken, TEST_USER } from './fakeCognito.js';

// Every test gets a page with Cognito and the API replaced, and fails if the app called
// an endpoint the fake API does not know.
export const test = base.extend({
  // `auto`: active in every test, also those that do not use `api` directly,
  // so no request can ever go to the real Cognito or a real API.
  cognito: [async ({ page }, use) => use(await fakeCognito(page)), { auto: true }],
  api: [
    async ({ page }, use) => {
      const api = await fakeApi(page);
      await use(api);
      expect(api.state.unhandled, 'requests not handled by the fake API').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const sidebar = (page) => page.locator('.sidebar');

export const toolbar = (page) => page.locator('.toolbar');

export const shownTitles = (page) => page.locator('.content .item-title');

export async function login(page) {
  await page.goto('/');
  await page.getByLabel('Adres email').fill(TEST_USER.email);
  // Any value: the fake Cognito accepts every password.
  await page.getByLabel('Hasło', { exact: true }).fill('Haslo-testowe1!');
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  await expect(sidebar(page).getByRole('button', { name: 'Wszystkie książki (35)' })).toBeVisible();
}

// Replaces the tokens the library stored with expired ones, so the next session check has to refresh them.
export async function expireStoredTokens(page) {
  const expired = fakeIdToken({ iat: 1, exp: 2 });
  await page.evaluate((token) => {
    Object.keys(localStorage)
      .filter((key) => key.endsWith('.idToken') || key.endsWith('.accessToken'))
      .forEach((key) => localStorage.setItem(key, token));
  }, expired);
}
