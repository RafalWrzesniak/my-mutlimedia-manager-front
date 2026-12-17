import { defineConfig } from '@playwright/test';
import { API_URL } from './e2e/support/fakeApi.js';

// Browser tests of the production build, without a backend: Cognito and the API are replaced
// in the browser (e2e/support). See README → "E2E tests".
const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'list' : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Locally the installed Google Chrome, so no browser download is needed.
    // In CI (Amplify) Playwright's own Chromium, installed in amplify.yml.
    channel: process.env.CI ? undefined : 'chrome',
    locale: 'pl-PL',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // A separate output directory, so the real build in build/ is never replaced by this one.
    command: `npx vite build --outDir build-e2e --emptyOutDir && npx vite preview --outDir build-e2e --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      // Fake but well-formed values: Cognito and the API are intercepted in the browser.
      VITE_USER_POOL_ID: 'eu-central-1_e2eFake',
      VITE_CLIENT_ID: 'e2efakeclientid',
      VITE_API_URL: API_URL,
    },
  },
});
