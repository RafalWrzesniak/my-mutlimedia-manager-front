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
    // Keep CRA's output directory so deployment does not need to change.
    outDir: 'build',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
});
