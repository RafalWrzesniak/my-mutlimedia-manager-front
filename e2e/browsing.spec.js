import { expect, login, shownTitles, sidebar, test, toolbar } from './support/app.js';
import { TEST_USER } from './support/fakeCognito.js';

test('logs in and shows the first page of the first book list', async ({ page, api }) => {
  await login(page);

  await expect(page.getByText(TEST_USER.preferredUsername)).toBeVisible();
  await expect(sidebar(page).getByRole('button', { name: 'Ulubione (2)' })).toBeVisible();
  await expect(shownTitles(page)).toHaveCount(30);
  await expect(page.getByText('1 / 2')).toBeVisible();
  expect(api.requestsTo('POST', '/user/lists')).toHaveLength(1);
});

test('pages through a list and switches lists and tabs', async ({ page }) => {
  await login(page);

  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByText('2 / 2')).toBeVisible();
  await expect(shownTitles(page)).toHaveCount(5);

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

test('returns to the login form when the session expires', async ({ page, api }) => {
  await login(page);
  const requestsBefore = api.state.requests.length;
  // A token whose exp claim is in the past.
  await page.evaluate(() => localStorage.setItem('authorizationBearer', `e30.${btoa('{"exp":1}')}.sig`));

  await toolbar(page).locator('select.select-wrapper').selectOption('title');

  await expect(page.getByRole('heading', { name: 'Logowanie' })).toBeVisible();
  await expect(page.getByText('Sesja wygasła, zaloguj się ponownie')).toBeVisible();
  expect(api.state.requests).toHaveLength(requestsBefore);
});
