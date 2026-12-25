import { expect, login, sidebar, test } from './support/app.js';

// "Dodaj", "Edytuj" and "Usuń" under the lists: layout and the fade of "Usuń", which unit tests (no CSS) cannot see.

const actions = (page) => page.locator('.sidebar-menu button');
const deleteAction = (page) => actions(page).filter({ hasText: 'Usuń' });

const boxes = (page) =>
  actions(page).evaluateAll((buttons) =>
    buttons.map((button) => {
      const { x, width } = button.getBoundingClientRect();
      return { text: button.textContent, x: Math.round(x), width: Math.round(width) };
    }),
  );

const style = (locator) =>
  locator.evaluate((element) => {
    const { opacity, visibility } = getComputedStyle(element);
    return { opacity: Number(opacity), visibility };
  });

// Samples the opacity of "Usuń" right after `change`, while the transition runs.
async function opacityDuring(page, change) {
  await change();
  const samples = [];
  for (let i = 0; i < 6; i += 1) {
    samples.push((await style(deleteAction(page))).opacity);
    await page.waitForTimeout(60);
  }
  return samples;
}

const hasValueBetween = (samples) => samples.some((opacity) => opacity > 0.05 && opacity < 0.95);

test('keeps the list actions in place when "Usuń" hides on an "all" list', async ({ page }) => {
  await login(page);
  await sidebar(page).getByRole('button', { name: 'Ulubione (2)' }).click();
  await expect(sidebar(page).getByRole('button', { name: 'Usuń' })).toBeVisible();
  const onOrdinaryList = await boxes(page);

  await sidebar(page).getByRole('button', { name: 'Wszystkie książki (35)' }).click();
  await expect(deleteAction(page)).toBeHidden();

  expect(await boxes(page)).toEqual(onOrdinaryList);
  expect(onOrdinaryList.map(({ text }) => text)).toEqual(['Dodaj', 'Edytuj', 'Usuń']);
});

test('fades "Usuń" out and in, and keeps its red color while it fades', async ({ page }) => {
  await login(page);
  await sidebar(page).getByRole('button', { name: 'Ulubione (2)' }).click();
  await expect.poll(async () => (await style(deleteAction(page))).opacity).toBe(1);
  const red = await deleteAction(page).evaluate((element) => getComputedStyle(element).color);

  const fadingOut = await opacityDuring(page, () =>
    sidebar(page).getByRole('button', { name: 'Wszystkie książki (35)' }).click(),
  );
  expect(hasValueBetween(fadingOut), `opacity while hiding: ${fadingOut}`).toBe(true);
  expect(await deleteAction(page).evaluate((element) => getComputedStyle(element).color)).toBe(red);
  await expect.poll(() => style(deleteAction(page))).toEqual({ opacity: 0, visibility: 'hidden' });

  const fadingIn = await opacityDuring(page, () => sidebar(page).getByRole('button', { name: 'Ulubione (2)' }).click());
  expect(hasValueBetween(fadingIn), `opacity while showing: ${fadingIn}`).toBe(true);
  await expect.poll(() => style(deleteAction(page))).toEqual({ opacity: 1, visibility: 'visible' });
});

test('keeps the list actions in place in the phone list panel', async ({ page }) => {
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const panel = page.locator('.mobile-left-panel');
  const openPanel = async () => {
    if (!(await panel.count())) await page.getByRole('button', { name: 'Moje listy' }).click();
    await expect(panel).toBeVisible();
  };

  await openPanel();
  await panel.getByRole('button', { name: 'Ulubione (2)' }).click();
  await openPanel();
  await expect(panel.getByRole('button', { name: 'Usuń' })).toBeVisible();
  const onOrdinaryList = await boxes(page);

  await panel.getByRole('button', { name: 'Wszystkie książki (35)' }).click();
  await openPanel();
  await expect(deleteAction(page)).toBeHidden();

  expect(await boxes(page)).toEqual(onOrdinaryList);
});
