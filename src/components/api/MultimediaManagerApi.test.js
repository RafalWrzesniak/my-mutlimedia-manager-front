import * as api from './MultimediaManagerApi';
import { server, http, HttpResponse, API, requests } from '../../test/server';

function lastRequest() {
  return requests[requests.length - 1];
}

beforeEach(() => {
  server.use(http.all(`${API}/*`, () => HttpResponse.json({ ok: true })));
});

describe('MultimediaManagerApi', () => {
  it('sends the stored bearer token', async () => {
    localStorage.setItem('authorizationBearer', 'jwt-token');
    let authorization;
    server.use(
      http.post(`${API}/user/lists`, ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ allLists: [] });
      }),
    );

    expect(await api.getUserListInfo({ syncInfo: {} })).toEqual({ allLists: [] });
    expect(authorization).toBe('jwt-token');
  });

  it('builds the list query with defaults', async () => {
    await api.getListById('l1', 'book');
    expect(lastRequest().path).toBe('/book/list');
    expect(lastRequest().params).toEqual({ listId: 'l1', direction: 'ASC', sortKey: 'id', page: '0', pageSize: '30' });
  });

  it('passes sorting, paging and search parameters', async () => {
    await api.getListById('l1', 'movie', 2, 'DESC', 'polishTitle', 30, 'polishTitle', 'Lot');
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
      () => api.getListById('l1', 'book', 0, 'ASC', 'title', 30, 'title', 'Tom & Jerry #1'),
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
    await vi.waitFor(() => expect(lastRequest()).toBeDefined());
    expect(lastRequest().params[param]).toBe(expected);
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

  it('calls onSuccess with the response and returns its data', async () => {
    server.use(http.get(`${API}/book/list`, () => HttpResponse.json({ productsNumber: 3 })));
    const onSuccess = vi.fn();
    const data = await api.getListById('l1', 'book', 0, 'ASC', 'id', 30, undefined, undefined, onSuccess);
    expect(data).toEqual({ productsNumber: 3 });
    expect(onSuccess.mock.calls[0][0].data).toEqual({ productsNumber: 3 });
  });

  it('calls onFailure when the server fails', async () => {
    server.use(http.get(`${API}/book/list`, () => new HttpResponse(null, { status: 500 })));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const onFailure = vi.fn();
    await api.getListById('l1', 'book', 0, 'ASC', 'id', 30, undefined, undefined, undefined, onFailure);
    expect(onFailure).toHaveBeenCalled();
  });

  it('removes a list only after the server confirms it', async () => {
    const onSuccess = vi.fn();
    await api.removeListFromUser('l1', 'book', onSuccess);
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(lastRequest()).toMatchObject({ method: 'DELETE', path: '/book/list', params: { listId: 'l1' } });
  });
});
