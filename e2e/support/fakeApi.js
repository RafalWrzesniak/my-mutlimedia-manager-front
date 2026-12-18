import { book, buildLists } from '../../src/test/fixtures.js';

// The production build used by the E2E tests points at this host (playwright.config.js).
// It does not exist, so a request the fake API does not handle can never reach a real server.
export const API_URL = 'http://api.e2e.test';

const TYPES = {
  book: { listType: 'BOOK_LIST', items: 'bookWithUserDetailsDtos', allFlag: 'allBooksList' },
  movie: { listType: 'MOVIE_LIST', items: 'movieWithUserDetailsDtos', allFlag: 'allMoviesList' },
  game: { listType: 'GAME_LIST', items: 'gameWithUserDetailsDtos', allFlag: 'allGamesList' },
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

// In-memory stand-in for the backend: keeps the user's lists, so a change made in one request
// is visible in the next one. Every request is recorded for assertions.
export async function fakeApi(page, { lists = buildLists() } = {}) {
  const state = {
    lists: structuredClone(lists),
    requests: [],
    unhandled: [],
    nextId: 1,
  };

  const findList = (id) => state.lists.find((list) => list.id === id);

  const handlers = {
    'POST /user/lists': () => ({ allLists: state.lists }),
    'POST /user/sync': () => ({}),

    'POST /:type/list': ({ type, params }) => {
      const list = { id: `new-${state.nextId++}`, name: params.listName, listType: TYPES[type].listType };
      list[TYPES[type].items] = [];
      state.lists.push(list);
      return list;
    },
    'POST /:type/list/rename': ({ params }) => {
      findList(params.listId).name = params.newListName;
      return {};
    },
    'DELETE /:type/list': ({ params }) => {
      state.lists = state.lists.filter((list) => list.id !== params.listId);
      return {};
    },
    'GET /:type/list': ({ type, params }) => {
      const items = [...findList(params.listId)[TYPES[type].items]];
      const key = params.sortKey;
      items.sort((a, b) => String(a[key] ?? '').localeCompare(String(b[key] ?? ''), 'pl', { numeric: true }));
      if (params.direction === 'DESC') {
        items.reverse();
      }
      const page = Number(params.page || 0);
      const pageSize = Number(params.pageSize || 30);
      return {
        productsNumber: items.length,
        [TYPES[type].items]: items.slice(page * pageSize, (page + 1) * pageSize),
      };
    },
    'POST /book/createBookUrl': ({ params }) => {
      const created = book(900 + state.nextId++, {
        id: params.url,
        lubimyCzytacUrl: params.url,
        title: 'Nowa książka',
      });
      const targets = state.lists.filter((list) => list.allBooksList || list.id === params.listId);
      targets.forEach((list) => list.bookWithUserDetailsDtos.push(created));
      return created;
    },
    'POST /:type/list/add': () => ({}),
    'DELETE /:type/list/remove': () => ({}),
    'POST /:type/finish': () => ({}),
    'POST /book/format': () => ({}),
  };

  function match(method, path) {
    for (const [pattern, handler] of Object.entries(handlers)) {
      const [patternMethod, patternPath] = pattern.split(' ');
      if (patternMethod !== method) continue;
      const regex = new RegExp(`^${patternPath.replace(':type', '(book|movie|game)')}$`);
      const found = path.match(regex);
      if (found) {
        return { handler, type: patternPath.includes(':type') ? found[1] : undefined };
      }
    }
    return undefined;
  }

  await page.route(`${API_URL}/**`, async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url());
    const params = Object.fromEntries(url.searchParams);
    const entry = {
      method: request.method(),
      path: url.pathname,
      params,
      body: readJson(request),
      authorization: request.headers().authorization,
    };
    state.requests.push(entry);

    const found = match(entry.method, entry.path);
    if (!found) {
      state.unhandled.push(`${entry.method} ${entry.path}`);
      return route.fulfill({
        status: 404,
        headers: CORS_HEADERS,
        json: { message: 'Not handled by the E2E fake API' },
      });
    }
    return route.fulfill({
      headers: CORS_HEADERS,
      json: found.handler({ type: found.type, params, body: entry.body }),
    });
  });

  return {
    state,
    requestsTo: (method, path) => state.requests.filter((r) => r.method === method && r.path === path),
    // Makes the next request to `path` (e.g. '/book/list') with `method` fail.
    failNext(method, path, status = 500) {
      return page.route(
        (url) => url.href.startsWith(`${API_URL}${path}`) && new URL(url).pathname === path,
        async (route) => {
          if (route.request().method() !== method) return route.fallback();
          return route.fulfill({ status, headers: CORS_HEADERS, json: { message: 'E2E failure' } });
        },
        { times: 1 },
      );
    },
  };
}

function readJson(request) {
  try {
    return request.postDataJSON();
  } catch {
    return null;
  }
}
