import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import ReactModal from 'react-modal';
import { server, requests } from './test/server';
import { retryConfig, setTokenProvider } from './components/api/httpClient';

// Retries of slow requests (cold Lambda) happen immediately in tests.
retryConfig.delayMs = 0;

// App.jsx calls ReactModal.setAppElement('#root') at import time.
const root = document.createElement('div');
root.id = 'root';
document.body.appendChild(root);
ReactModal.setAppElement(root);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  requests.length = 0;
  localStorage.clear();
  setTokenProvider(undefined);
});
afterAll(() => server.close());
