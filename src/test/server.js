import { http, HttpResponse } from 'msw/http';
import { setupServer } from 'msw/node';

// Matches the non-production API base used by MultimediaManagerApi.
export const API = 'http://localhost:8080';

export const server = setupServer();

// Records every request the app sends, so tests can assert on URLs, methods and bodies.
export const requests = [];

server.events.on('request:start', async ({ request }) => {
  const url = new URL(request.url);
  let body = null;
  if (request.method !== 'GET' && request.method !== 'DELETE') {
    const text = await request.clone().text();
    body = text ? JSON.parse(text) : null;
  }
  requests.push({
    method: request.method,
    path: url.pathname,
    params: Object.fromEntries(url.searchParams),
    body,
    url,
  });
});

export function requestsTo(method, path) {
  return requests.filter((r) => r.method === method && r.path === path);
}

export { http, HttpResponse };
