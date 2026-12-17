import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    // amazon-cognito-identity-js depends on the `buffer` package, which expects
    // Node's `global`. CRA's webpack provided it; Vite does not.
    global: 'globalThis',
  },
  server: {
    // Same port as the former CRA dev server, so the backend's CORS setup keeps working.
    port: 3000,
  },
  build: {
    // Keep CRA's output directory: AWS Amplify deploys from build/ (amplify.yml).
    outDir: 'build',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // Same origin as the dev API, so jsdom's XHR does not apply CORS to MSW responses.
    environmentOptions: { jsdom: { url: 'http://localhost:8080' } },
    setupFiles: './src/setupTests.js',
    // Playwright specs live in e2e/ and run with `yarn e2e`.
    exclude: ['**/node_modules/**', 'e2e/**'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/*.test.{js,jsx}', 'src/test/**', 'src/setupTests.js', 'src/index.jsx'],
      reporter: ['text', 'html'],
    },
  },
});
