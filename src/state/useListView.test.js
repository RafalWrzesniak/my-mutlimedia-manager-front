import { act, renderHook, waitFor } from '@testing-library/react';
import { delay } from 'msw';
import { pageSizeFor, useListView } from './useListView';
import { userListsReducer } from './useUserLists';
import { book, buildLists, range } from '../test/fixtures';
import { server, http, HttpResponse, API, requestsTo } from '../test/server';

const titles = (items) => items.map((item) => item.title);

function renderView(lists = buildLists(), pageSize) {
  const callbacks = { onLoading: vi.fn(), onLoaded: vi.fn(), onError: vi.fn() };
  const hook = renderHook(({ lists, pageSize }) => useListView(lists, callbacks, pageSize), { initialProps: { lists, pageSize } });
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

    await waitFor(() => expect(titles(result.current.items)).toEqual(['Book 7']));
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

    await waitFor(() => expect(titles(result.current.items)).toEqual(['Book 2']));
    // The slower, older response arrives meanwhile and must not replace the newer one.
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(titles(result.current.items)).toEqual(['Book 2']);
  });

  it('fetches the sorted view again when the active list changes', async () => {
    serveBooks(() => HttpResponse.json({ productsNumber: 1, bookWithUserDetailsDtos: [book(1)] }));
    const lists = buildLists();
    const { result, rerender } = renderView(lists);

    act(() => result.current.toggleSortDirection());
    await waitFor(() => expect(requestsTo('GET', '/book/list')).toHaveLength(1));

    rerender({ lists: userListsReducer(lists, { type: 'itemAdded', listId: 'b-all', item: book(50) }) });
    await waitFor(() => expect(requestsTo('GET', '/book/list')).toHaveLength(2));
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

  describe('pages of whole rows', () => {
    // 35 books in the all-books list of the fixtures.
    const lists = buildLists();

    it('rounds about 30 items up to whole rows', () => {
      expect(pageSizeFor(undefined)).toBe(30);
      expect(pageSizeFor(10)).toBe(30);
      expect(pageSizeFor(7)).toBe(35);
      expect(pageSizeFor(8)).toBe(32);
      expect(pageSizeFor(3)).toBe(30);
    });

    it('adds items at the end of the page when more columns fit, and takes them away again', () => {
      const { result, rerender } = renderView(lists, 30);
      expect(result.current.items).toHaveLength(30);
      expect(result.current.totalPages).toBe(2);

      rerender({ lists, pageSize: 35 });
      expect(titles(result.current.items).slice(0, 30)).toEqual(titles(lists[0].bookWithUserDetailsDtos.slice(0, 30)));
      expect(result.current.items).toHaveLength(35);
      expect(result.current.totalPages).toBe(1);

      rerender({ lists, pageSize: 30 });
      expect(result.current.items).toHaveLength(30);
      expect(result.current.totalPages).toBe(2);
    });

    it('keeps the first item of a later page when the page size changes', () => {
      const { result, rerender } = renderView(lists, 10);
      act(() => result.current.setPage(1));
      expect(titles(result.current.items)[0]).toBe('Book 11');

      rerender({ lists, pageSize: 7 });
      expect(titles(result.current.items)).toEqual(['Book 11', 'Book 12', 'Book 13', 'Book 14', 'Book 15', 'Book 16', 'Book 17']);
      // 10 items before it make two pages of 7 back: 4-10 and 1-3.
      expect(result.current.page).toBe(2);
      expect(result.current.totalPages).toBe(2 + 4);
    });

    it('moves by the current page size from the current first item', () => {
      const { result, rerender } = renderView(lists, 10);
      act(() => result.current.setPage(1));
      rerender({ lists, pageSize: 7 });

      act(() => result.current.setPage(result.current.page + 1));
      expect(titles(result.current.items)[0]).toBe('Book 18');

      act(() => result.current.setPage(result.current.page - 1));
      act(() => result.current.setPage(result.current.page - 1));
      expect(titles(result.current.items)[0]).toBe('Book 4');

      act(() => result.current.setPage(result.current.page - 1));
      expect(titles(result.current.items)[0]).toBe('Book 1');
      expect(result.current.page).toBe(0);
    });

    it('shows as many recently finished items as fit on a page', () => {
      const withFinished = buildLists();
      withFinished[0].bookWithUserDetailsDtos.forEach((item, i) => { item.readOn = `2024-01-${String((i % 28) + 1).padStart(2, '0')}`; });
      const { result } = renderView(withFinished, 35);

      act(() => result.current.toggleRecentlyDone());

      expect(result.current.items).toHaveLength(35);
      expect(result.current.totalPages).toBe(1);
    });

    it('asks the server for a page that starts in the middle of its pages, and cuts it', async () => {
      const all = range(80, book);
      serveBooks(({ request }) => {
        const params = new URL(request.url).searchParams;
        const page = Number(params.get('page'));
        const size = Number(params.get('pageSize'));
        return HttpResponse.json({ productsNumber: all.length, bookWithUserDetailsDtos: all.slice(page * size, (page + 1) * size) });
      });
      const { result, rerender, callbacks } = renderView(lists, 30);
      const loaded = (times) => waitFor(() => expect(callbacks.onLoaded).toHaveBeenCalledTimes(times));
      act(() => result.current.toggleSortDirection());
      await loaded(1);

      act(() => result.current.setPage(1));
      await loaded(2);
      expect(requestsTo('GET', '/book/list').at(-1).params).toMatchObject({ page: '1', pageSize: '30' });
      expect(titles(result.current.items)[0]).toBe('Book 31');

      rerender({ lists, pageSize: 35 });
      await loaded(3);
      expect(requestsTo('GET', '/book/list').at(-1).params).toMatchObject({ page: '0', pageSize: '65' });
      expect(result.current.items).toHaveLength(35);
      expect(titles(result.current.items)[0]).toBe('Book 31');
      expect(titles(result.current.items).at(-1)).toBe('Book 65');
      expect(result.current.page).toBe(1);
      expect(result.current.totalPages).toBe(1 + 2);
    });
  });
});
