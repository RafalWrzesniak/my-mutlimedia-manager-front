import { expect, login, test } from './support/app.js';

// Pages hold whole rows: about 30 items, rounded up to the number of columns that fit now.
// The fake API has 35 books in "Wszystkie książki".

const covers = (page) => page.locator('.content .item-button');
const shownTitles = (page) => page.locator('.content .item-title').allTextContents();

// Columns of the grid and how many items its last row has.
const rows = (page) =>
  page.locator('.content').evaluate((grid) => {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const items = grid.children.length;
    return { columns, lastRow: items % columns || columns };
  });

test.use({ viewport: { width: 2560, height: 1440 } });

test('fills the last row when the details panel takes columns away, and gives them back on close', async ({ page }) => {
  await login(page);
  await expect(covers(page)).toHaveCount(30);
  expect(await rows(page)).toEqual({ columns: 10, lastRow: 10 });
  const before = await shownTitles(page);
  await expect(page.getByText('1 / 2')).toBeVisible();

  await covers(page).nth(4).click();
  await expect(page.getByRole('button', { name: 'Zamknij szczegóły' })).toBeVisible();

  await expect(covers(page)).toHaveCount(35);
  expect(await rows(page)).toEqual({ columns: 7, lastRow: 7 });
  expect((await shownTitles(page)).slice(0, 30)).toEqual(before);
  // All 35 books fit now, so there is no second page.
  await expect(page.getByText(/\d+ \/ \d+/)).toHaveCount(0);

  await page.getByRole('button', { name: 'Zamknij szczegóły' }).click();
  await expect(covers(page)).toHaveCount(30);
  expect(await shownTitles(page)).toEqual(before);
  await expect(page.getByText('1 / 2')).toBeVisible();
});

test('keeps the first item of a later page when the details panel opens', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByText('2 / 2')).toBeVisible();
  const secondPage = await shownTitles(page);

  await covers(page).first().click();
  await expect(page.getByRole('button', { name: 'Zamknij szczegóły' })).toBeVisible();

  // The end of the list: nothing more to fill the row with.
  expect(await shownTitles(page)).toEqual(secondPage);
  await expect(page.getByText('2 / 2')).toBeVisible();

  // Back one page of 35: the whole list, so no pages any more.
  await page.getByRole('button', { name: 'Wstecz' }).click();
  await expect(covers(page)).toHaveCount(35);
  await expect(page.getByText(/\d+ \/ \d+/)).toHaveCount(0);
});
