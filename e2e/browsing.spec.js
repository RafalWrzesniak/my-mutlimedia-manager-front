import { expect, expireStoredTokens, login, shownTitles, sidebar, test, toolbar } from './support/app.js';
import { TEST_USER } from './support/fakeCognito.js';

// Pages hold whole rows: at the default 1280px window 4 columns fit, so a page has 32 of the 35 books.

test('logs in and shows the first page of the first book list', async ({ page, api }) => {
  await login(page);

  await expect(page.getByText(TEST_USER.preferredUsername)).toBeVisible();
  await expect(sidebar(page).getByRole('button', { name: 'Ulubione (2)' })).toBeVisible();
  await expect(shownTitles(page)).toHaveCount(32);
  await expect(page.getByText('1 / 2')).toBeVisible();
  expect(api.requestsTo('POST', '/user/lists')).toHaveLength(1);
});

test('pages through a list and switches lists and tabs', async ({ page }) => {
  await login(page);

  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByText('2 / 2')).toBeVisible();
  await expect(shownTitles(page)).toHaveCount(3);

  await sidebar(page).getByRole('button', { name: 'Ulubione (2)' }).click();
  await expect(shownTitles(page)).toHaveText(['Book 2', 'Book 5']);

  await page.getByText('Filmy', { exact: true }).click();
  await expect(sidebar(page).getByRole('button', { name: 'Wszystkie filmy (3)' })).toBeVisible();
  await expect(shownTitles(page)).toHaveText(['Film 1', 'Film 2', 'Film 3']);

  await page.getByText('Gry', { exact: true }).click();
  await expect(shownTitles(page)).toHaveText(['Game 1', 'Game 2']);
});

test('sorts on the server', async ({ page, api }) => {
  await login(page);

  await toolbar(page).locator('select.select-wrapper').selectOption('title');
  await toolbar(page).getByRole('button', { name: 'Rosnąco' }).click();

  await expect(shownTitles(page).first()).toHaveText('Book 35');
  expect(api.requestsTo('GET', '/book/list').at(-1).params).toMatchObject({
    listId: 'b-all',
    sortKey: 'title',
    direction: 'DESC',
  });
});

test('opens the details of an item', async ({ page }) => {
  await login(page);

  await page.getByRole('button', { name: 'Book 1', exact: true }).click();

  await expect(page.getByRole('link', { name: 'Book 1' })).toHaveAttribute(
    'href',
    'https://lubimyczytac.pl/ksiazka/1/book-1',
  );
  await expect(page.getByText('Author 1')).toBeVisible();
});

test('keeps the user signed in after a reload', async ({ page, cognito }) => {
  await login(page);

  await page.reload();

  await expect(sidebar(page).getByRole('button', { name: 'Wszystkie książki (35)' })).toBeVisible();
  await expect(page.getByText(TEST_USER.preferredUsername)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Logowanie' })).toBeHidden();
  expect(cognito.operations.filter((operation) => operation === 'InitiateAuth')).toHaveLength(1);
});

test('refreshes expired tokens before calling the API', async ({ page, api, cognito }) => {
  await login(page);
  await expireStoredTokens(page);

  await toolbar(page).locator('select.select-wrapper').selectOption('title');

  await expect(shownTitles(page).first()).toHaveText('Book 1');
  expect(cognito.operations).toContain('GetTokensFromRefreshToken');
  const listRequest = api.requestsTo('GET', '/book/list').at(-1);
  expect(JSON.parse(Buffer.from(listRequest.authorization.split('.')[1], 'base64url'))).toMatchObject({ refreshed: true });
});

test('keeps the rotated refresh token for the next refresh', async ({ page, api, cognito }) => {
  await login(page);

  for (const sortKey of ['title', 'updatedOn']) {
    await expireStoredTokens(page);
    await toolbar(page).locator('select.select-wrapper').selectOption(sortKey);
    await expect(shownTitles(page).first()).toBeVisible();
  }

  // Each refresh sent the token issued by the previous one; the fake rejects any other.
  expect(cognito.operations.filter((operation) => operation === 'GetTokensFromRefreshToken')).toHaveLength(2);
  expect(cognito.refreshTokens).toHaveLength(3);
  const stored = await page.evaluate(() =>
    Object.keys(localStorage).filter((key) => key.endsWith('.refreshToken')).map((key) => localStorage.getItem(key)));
  expect(stored).toEqual([cognito.refreshTokens.at(-1)]);
  await expect(page.getByRole('heading', { name: 'Logowanie' })).toBeHidden();
  expect(api.requestsTo('GET', '/book/list').length).toBeGreaterThan(0);
});

test('returns to the login form when the session cannot be refreshed', async ({ page, api, cognito }) => {
  await login(page);
  const requestsBefore = api.state.requests.length;
  cognito.rejectRefresh = true;
  await expireStoredTokens(page);

  await toolbar(page).locator('select.select-wrapper').selectOption('title');

  await expect(page.getByRole('heading', { name: 'Logowanie' })).toBeVisible();
  await expect(page.getByText('Sesja wygasła, zaloguj się ponownie')).toBeVisible();
  expect(api.state.requests).toHaveLength(requestsBefore);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Logowanie' })).toBeVisible();
});

// Revoking the refresh token (RevokeToken) is done by the Cognito library, and only for real tokens
// that carry `origin_jti`; the fake tokens do not, so it is not checked here.
test('logs out and leaves no user data on the device', async ({ page }) => {
  await login(page);

  await page.getByRole('button', { name: 'Wyloguj' }).click();

  await expect(page.getByRole('heading', { name: 'Logowanie' })).toBeVisible();
  await expect(page.getByText(TEST_USER.preferredUsername)).toHaveCount(0);
  // Neither our cached lists nor the library's tokens are left behind.
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key !== 'savedShowTitle'))).toEqual([]);

  // Not signed in again after a reload.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Logowanie' })).toBeVisible();
});
