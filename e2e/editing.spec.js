import { expect, login, sidebar, test, toolbar } from './support/app.js';

test('creates, renames and removes a list', async ({ page, api }) => {
  await login(page);

  await sidebar(page).getByRole('button', { name: 'Dodaj' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Do przeczytania');
  await page.getByRole('dialog').getByRole('button', { name: 'Dodaj' }).click();
  const created = sidebar(page).getByRole('button', { name: /^Do przeczytania/ });
  await expect(created).toBeVisible();
  expect(api.requestsTo('POST', '/book/list')[0].params).toEqual({ listName: 'Do przeczytania' });

  await created.click();
  await sidebar(page).getByRole('button', { name: 'Edytuj' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Na wakacje');
  await page.getByRole('dialog').getByRole('textbox').press('Enter');
  await expect(page.getByText("Zmieniłeś nazwę listy z 'Do przeczytania' na 'Na wakacje'")).toBeVisible();
  const renamed = sidebar(page).getByRole('button', { name: /^Na wakacje/ });
  await expect(renamed).toBeVisible();

  await renamed.click();
  await sidebar(page).getByRole('button', { name: 'Usuń' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Potwierdź' }).click();
  await expect(renamed).toHaveCount(0);
  expect(api.state.lists.map((list) => list.name)).not.toContain('Na wakacje');
});

test('keeps a list when the server fails to remove it', async ({ page, api }) => {
  await login(page);
  await api.failNext('DELETE', '/book/list');

  await sidebar(page).getByRole('button', { name: 'Ulubione (2)' }).click();
  await sidebar(page).getByRole('button', { name: 'Usuń' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Potwierdź' }).click();

  await expect(page.getByText('Nie udało się usunąć listy "Ulubione"')).toBeVisible();
  await expect(sidebar(page).getByRole('button', { name: 'Ulubione (2)' })).toBeVisible();
});

test('adds a book from a URL to the chosen list and the all-books list', async ({ page, api }) => {
  const url = 'https://lubimyczytac.pl/ksiazka/123/nowa-ksiazka';
  await login(page);

  await toolbar(page).getByRole('button', { name: 'Dodaj' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Dodaj' })).toBeDisabled();
  await dialog.getByRole('textbox').fill(url);
  await dialog.getByRole('combobox').first().selectOption({ label: 'Ulubione' });
  await dialog.getByRole('button', { name: 'Dodaj' }).click();

  await expect(sidebar(page).getByRole('button', { name: 'Ulubione (3)' })).toBeVisible();
  await expect(sidebar(page).getByRole('button', { name: 'Wszystkie książki (36)' })).toBeVisible();
  expect(api.requestsTo('POST', '/book/createBookUrl')[0].params).toMatchObject({ url, listId: 'b-fav' });
});
