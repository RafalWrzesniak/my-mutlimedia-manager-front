import * as api from './MultimediaManagerApi';
import { server, http, HttpResponse, API, requests } from '../../test/server';
import { setTokenProvider } from './httpClient';

function lastRequest() {
  return requests[requests.length - 1];
}

beforeEach(() => {
  server.use(http.all(`${API}/*`, () => HttpResponse.json({ ok: true })));
});

describe('MultimediaManagerApi', () => {
  it('sends the bearer token and resolves with the body', async () => {
    setTokenProvider(async () => 'jwt-token');
    let authorization;
    server.use(
      http.post(`${API}/user/lists`, ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ allLists: [] });
      }),
    );

    expect(await api.getUserListInfo({ syncInfo: {} })).toEqual({ allLists: [] });
    expect(authorization).toBe('jwt-token');
    expect(lastRequest().body).toEqual({ syncInfo: {} });
  });

  it('builds the list query with defaults', async () => {
    await api.getListById({ listId: 'l1', apiType: 'book' });
    expect(lastRequest().path).toBe('/book/list');
    expect(lastRequest().params).toEqual({ listId: 'l1', direction: 'ASC', sortKey: 'id', page: '0', pageSize: '30' });
  });

  it('passes sorting, paging and search parameters', async () => {
    await api.getListById({
      listId: 'l1',
      apiType: 'movie',
      page: 2,
      direction: 'DESC',
      sortKey: 'polishTitle',
      pageSize: 30,
      propertyName: 'polishTitle',
      valueToFind: 'Lot',
    });
    expect(lastRequest().params).toEqual({
      listId: 'l1',
      direction: 'DESC',
      sortKey: 'polishTitle',
      page: '2',
      pageSize: '30',
      propertyName: 'polishTitle',
      value: 'Lot',
    });
  });

  it.each([
    [
      'search value',
      () => api.getListById({ listId: 'l1', apiType: 'book', propertyName: 'title', valueToFind: 'Tom & Jerry #1' }),
      'value',
      'Tom & Jerry #1',
    ],
    [
      'new list name',
      () => api.createNewList('Do kupienia & przeczytania', 'book'),
      'listName',
      'Do kupienia & przeczytania',
    ],
    ['renamed list name', () => api.renameListOnServer('A+B', 'l1', 'book'), 'newListName', 'A+B'],
    [
      'registration email',
      () => api.registerInApp('id-1', 'Ala & Kot', 'ala+test@example.com'),
      'email',
      'ala+test@example.com',
    ],
  ])('encodes the %s', async (_, call, param, expected) => {
    await call();
    expect(lastRequest().params[param]).toBe(expected);
  });

  it.each([
    ['book', 'Paper', '/book/createBookUrl', { url: 'u', listId: 'l1', bookFormat: 'Paper' }],
    ['game', 'PC', '/game/createGameUrl', { url: 'u', listId: 'l1', gamePlatform: 'PC' }],
    ['movie', 'ignored', '/movie/create', { url: 'u', listId: 'l1' }],
  ])('creates a %s from a URL', async (apiType, variant, path, params) => {
    await api.createItemFromUrl(apiType, 'u', 'l1', variant);
    expect(lastRequest()).toMatchObject({ method: 'POST', path, params });
  });

  it('leaves out an empty list and variant when creating from a URL', async () => {
    await api.createItemFromUrl('book', 'u', '', '');
    expect(lastRequest().params).toEqual({ url: 'u' });
  });

  it.each([
    ['book', '/book/format', { bookId: 'b1', bookFormat: 'Digital' }, 'Digital'],
    ['game', '/game/platform', { gameId: 'b1', gamePlatform: 'PS5' }, 'PS5'],
  ])('saves the %s variant', async (apiType, path, params, value) => {
    await api.saveVariant(apiType, 'b1', value);
    expect(lastRequest()).toMatchObject({ method: 'POST', path, params });
  });

  it('uses the game-specific finish endpoint', async () => {
    await api.finishItem('https://www.gry-online.pl/gry/x', '2024-05-01', '12', 'game');
    expect(lastRequest().path).toBe('/game/finishGame');
    expect(lastRequest().params).toEqual({
      gameId: 'https://www.gry-online.pl/gry/x',
      finishDate: '2024-05-01',
      playedHours: '12',
    });

    await api.finishItem('https://lubimyczytac.pl/ksiazka/1', '2024-05-02', '', 'book');
    expect(lastRequest().path).toBe('/book/finish');
    expect(lastRequest().params).toEqual({ id: 'https://lubimyczytac.pl/ksiazka/1', finishDate: '2024-05-02' });
  });

  it('rejects when the server fails', async () => {
    server.use(http.get(`${API}/book/list`, () => new HttpResponse(null, { status: 500 })));
    await expect(api.getListById({ listId: 'l1', apiType: 'book' })).rejects.toThrow();
  });

  it('removes a list with DELETE', async () => {
    await api.removeListFromUser('l1', 'book');
    expect(lastRequest()).toMatchObject({ method: 'DELETE', path: '/book/list', params: { listId: 'l1' } });
  });
});
