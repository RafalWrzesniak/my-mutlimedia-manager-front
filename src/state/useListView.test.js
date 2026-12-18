import { act, renderHook } from '@testing-library/react';
import { delay } from 'msw';
import { useListView } from './useListView';
import { userListsReducer } from './useUserLists';
import { book, buildLists } from '../test/fixtures';
import { server, http, HttpResponse, API, requestsTo } from '../test/server';

const titles = (items) => items.map((item) => item.title);

function renderView(lists = buildLists()) {
  const callbacks = { onLoading: vi.fn(), onLoaded: vi.fn(), onError: vi.fn() };
  const hook = renderHook(({ lists }) => useListView(lists, callbacks), { initialProps: { lists } });
  return { ...hook, callbacks };
}

function serveBooks(resolver) {
  server.use(http.get(`${API}/book/list`, resolver));
}

describe('useListView', () => {
  it('pages the default view locally', () => {
    const { result } = renderView();

    expect(result.current.activeList.id).toBe('b-all');
    expect(result.current.items).toHaveLength(30);
    expect(result.current.totalPages).toBe(2);

    act(() => result.current.setPage(1));
    expect(titles(result.current.items)).toEqual(['Book 31', 'Book 32', 'Book 33', 'Book 34', 'Book 35']);
    expect(requestsTo('GET', '/book/list')).toHaveLength(0);
  });

  it('sends one search request once typing stops', async () => {
    serveBooks(() => HttpResponse.json({ productsNumber: 31, bookWithUserDetailsDtos: [book(7)] }));
    const { result, callbacks } = renderView();

    act(() => result.current.setSearch('title', 'B'));
    act(() => result.current.setSearch('title', 'Bo'));
    act(() => result.current.setSearch('title', 'Boo'));
    expect(result.current.search.text).toBe('Boo');

    await vi.waitFor(() => expect(titles(result.current.items)).toEqual(['Book 7']));
    expect(requestsTo('GET', '/book/list')).toHaveLength(1);
    expect(requestsTo('GET', '/book/list')[0].params).toMatchObject({ propertyName: 'title', value: 'Boo' });
    expect(result.current.totalPages).toBe(2);
    expect(callbacks.onLoading).toHaveBeenCalledWith('Szukam na tej liście: Boo');
  });

  it('shows only the response to the latest query', async () => {
    serveBooks(async ({ request }) => {
      const sortKey = new URL(request.url).searchParams.get('sortKey');
      if (sortKey === 'title') {
        await delay(200);
        return HttpResponse.json({ productsNumber: 1, bookWithUserDetailsDtos: [book(1)] });
      }
      return HttpResponse.json({ productsNumber: 1, bookWithUserDetailsDtos: [book(2)] });
    });
    const { result } = renderView();

    act(() => result.current.setSortKey('title'));
    act(() => result.current.setSortKey('datePublished'));

    await vi.waitFor(() => expect(titles(result.current.items)).toEqual(['Book 2']));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(titles(result.current.items)).toEqual(['Book 2']);
  });

  it('fetches the sorted view again when the active list changes', async () => {
    serveBooks(() => HttpResponse.json({ productsNumber: 1, bookWithUserDetailsDtos: [book(1)] }));
    const lists = buildLists();
    const { result, rerender } = renderView(lists);

    act(() => result.current.toggleSortDirection());
    await vi.waitFor(() => expect(requestsTo('GET', '/book/list')).toHaveLength(1));

    rerender({ lists: userListsReducer(lists, { type: 'itemAdded', listId: 'b-all', item: book(50) }) });
    await vi.waitFor(() => expect(requestsTo('GET', '/book/list')).toHaveLength(2));
    expect(requestsTo('GET', '/book/list')[1].params).toMatchObject({ direction: 'DESC', sortKey: 'createdOn' });
  });

  it('resets sorting and search when another list is chosen', async () => {
    serveBooks(() => HttpResponse.json({ productsNumber: 1, bookWithUserDetailsDtos: [book(1)] }));
    const { result } = renderView();
    act(() => result.current.setSortKey('title'));
    act(() => result.current.setSearch('title', 'Bo'));

    act(() => result.current.selectList('b-fav'));

    expect(result.current.sort).toEqual({ key: 'createdOn', direction: 'ASC' });
    expect(result.current.search).toEqual({ field: 'title', text: '' });
    expect(titles(result.current.items)).toEqual(['Book 2', 'Book 5']);
  });

  it('falls back to the first list of the tab when the chosen one is gone', () => {
    const lists = buildLists();
    const { result, rerender } = renderView(lists);
    act(() => result.current.selectList('b-fav'));

    rerender({ lists: userListsReducer(lists, { type: 'listRemoved', listId: 'b-fav' }) });

    expect(result.current.activeList.id).toBe('b-all');
  });

  it('switches tabs with the default search field of the new tab', () => {
    const { result } = renderView();

    act(() => result.current.selectTab('MOVIE_LIST'));

    expect(result.current.activeList.id).toBe('m-all');
    expect(result.current.search).toEqual({ field: 'polishTitle', text: '' });
    expect(result.current.items).toHaveLength(3);
  });

  it('shows the recently finished items of the tab and toggles back', () => {
    const lists = buildLists();
    lists[0].bookWithUserDetailsDtos[2].readOn = '2024-01-01';
    lists[0].bookWithUserDetailsDtos[6].readOn = '2024-06-01';
    const { result } = renderView(lists);

    act(() => result.current.toggleRecentlyDone());
    expect(titles(result.current.items)).toEqual(['Book 7', 'Book 3']);
    expect(result.current.totalPages).toBe(1);

    act(() => result.current.toggleRecentlyDone());
    expect(result.current.items).toHaveLength(30);
  });
});
