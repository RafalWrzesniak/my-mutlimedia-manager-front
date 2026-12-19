import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Same port as the former CRA dev server, so the backend's CORS setup keeps working.
    port: 3000,
  },
  build: {
    // Keep CRA's output directory: AWS Amplify deploys from build/ (amplify.yml).
    outDir: 'build',
    rolldownOptions: {
      output: {
        // Libraries that rarely change get their own files, so browsers keep them cached across deploys.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'cognito', test: /node_modules[\\/](amazon-cognito-identity-js|@aws-crypto|buffer|base64-js|ieee754)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // Same origin as the dev API, so jsdom's XHR does not apply CORS to MSW responses.
    environmentOptions: { jsdom: { url: 'http://localhost:8080' } },
    // Overrides VITE_API_URL set in the environment (Amplify), so MSW handlers match.
    env: { VITE_API_URL: 'http://localhost:8080' },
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
