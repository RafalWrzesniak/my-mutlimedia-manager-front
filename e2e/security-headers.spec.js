import fs from 'node:fs';
import YAML from 'yaml';
import { expect, login, sidebar, test } from './support/app.js';
import { API_URL } from './support/fakeApi.js';

// The Content-Security-Policy Amplify sends (customHttp.yml), adapted to the test setup:
// the fake API runs on plain http, so it is allowed and requests are not upgraded to https.
function testPolicy() {
  const config = YAML.parse(fs.readFileSync(new URL('../customHttp.yml', import.meta.url), 'utf8'));
  const policy = config.customHeaders[0].headers.find((header) => header.key === 'Content-Security-Policy').value;
  return policy
    .replace('connect-src', `connect-src ${new URL(API_URL).origin}`)
    .replace(/;\s*upgrade-insecure-requests/, '');
}

test.beforeEach(async ({ page, baseURL }) => {
  const policy = testPolicy();
  await page.route((url) => url.origin === new URL(baseURL).origin, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': policy } });
  });
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.cspViolations.push(`${event.effectiveDirective}: ${event.blockedURI}`);
    });
  });
});

test('works under the Content-Security-Policy sent by Amplify', async ({ page }) => {
  await login(page);

  // Details are a lazily loaded chunk; the dialogs come from react-modal.
  await page.getByRole('button', { name: 'Book 1', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Book 1' })).toBeVisible();
  await sidebar(page).getByRole('button', { name: 'Dodaj' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();

  expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
  expect(await page.evaluate(() => document.fonts.check('16px Roboto'))).toBe(true);
});

test('blocks requests to hosts outside the policy', async ({ page }) => {
  await login(page);

  await page.evaluate(() => fetch('https://example.com/').catch(() => {}));

  await expect.poll(() => page.evaluate(() => window.cspViolations)).toEqual(['connect-src: https://example.com/']);
});
