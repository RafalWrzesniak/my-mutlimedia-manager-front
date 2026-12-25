import { act, renderHook, waitFor } from '@testing-library/react';
import { listsContainingItem, userListsReducer, useUserLists } from './useUserLists';
import { book, buildLists } from '../test/fixtures';
import { server, http, HttpResponse, API, requestsTo } from '../test/server';

const itemIds = (list) => list.bookWithUserDetailsDtos.map((item) => item.id);

describe('userListsReducer', () => {
  it('adds a list in name order', () => {
    const lists = buildLists();
    const next = userListsReducer(lists, {
      type: 'listCreated',
      list: { id: 'b-new', name: 'Aaa', listType: 'BOOK_LIST', bookWithUserDetailsDtos: [] },
    });
    expect(next.map((list) => list.name)[0]).toBe('Aaa');
    expect(lists).toHaveLength(4);
  });

  it('renames and removes a list without touching the others', () => {
    const lists = buildLists();
    const renamed = userListsReducer(lists, { type: 'listRenamed', listId: 'b-fav', name: 'Nowa' });
    expect(renamed[1].name).toBe('Nowa');
    expect(renamed[0]).toBe(lists[0]);
    expect(lists[1].name).toBe('Ulubione');

    const removed = userListsReducer(lists, { type: 'listRemoved', listId: 'b-fav' });
    expect(removed.map((list) => list.id)).toEqual(['b-all', 'm-all', 'g-all']);
  });

  it('adds and removes an item without changing the previous state', () => {
    const lists = buildLists();
    const added = userListsReducer(lists, { type: 'itemAdded', listId: 'b-fav', item: book(50) });
    expect(itemIds(added[1])).toEqual([book(2).id, book(5).id, book(50).id]);
    expect(itemIds(lists[1])).toHaveLength(2);

    const removed = userListsReducer(added, { type: 'itemRemoved', listId: 'b-fav', itemId: book(2).id });
    expect(itemIds(removed[1])).toEqual([book(5).id, book(50).id]);
  });

  it('updates an item in every list that contains it', () => {
    const lists = buildLists();
    const updated = book(2, { bookFormat: 'Digital' });
    const next = userListsReducer(lists, { type: 'itemUpdated', item: updated });

    expect(next[0].bookWithUserDetailsDtos[1]).toBe(updated);
    expect(next[1].bookWithUserDetailsDtos[0]).toBe(updated);
    expect(next[2]).toBe(lists[2]);
    expect(lists[0].bookWithUserDetailsDtos[1].bookFormat).toBeUndefined();
  });

  it('finds the lists that contain an item', () => {
    expect(listsContainingItem(buildLists(), book(5).id).map((list) => list.id)).toEqual(['b-all', 'b-fav']);
  });
});

describe('useUserLists', () => {
  beforeEach(() => {
    server.use(http.post(`${API}/user/sync`, () => HttpResponse.json({})));
  });

  it('does not report loading the lists to the server', async () => {
    const { result } = renderHook(() => useUserLists());
    act(() => result.current.loadLists(buildLists()));

    expect(result.current.lists).toHaveLength(4);
    expect(requestsTo('POST', '/user/sync')).toHaveLength(0);
  });

  it('reports changes made together in one sync and caches the new lists', async () => {
    const { result } = renderHook(() => useUserLists());
    act(() => result.current.loadLists(buildLists()));

    act(() => {
      result.current.addItem('b-fav', book(50));
      result.current.addItem('b-all', book(50));
    });

    await waitFor(() => expect(localStorage.getItem('allUserLists')).not.toBeNull());
    expect(requestsTo('POST', '/user/sync')).toHaveLength(1);
    expect(requestsTo('POST', '/user/sync')[0].body.changedListIds).toEqual(['b-fav', 'b-all']);
    const cached = JSON.parse(localStorage.getItem('allUserLists'));
    expect(itemIds(cached[1])).toContain(book(50).id);
  });

  it('reports an item update for every list that contains the item', async () => {
    const { result } = renderHook(() => useUserLists());
    act(() => result.current.loadLists(buildLists()));

    act(() => result.current.updateItem(book(5, { readOn: '2024-01-01' })));

    await waitFor(() => expect(requestsTo('POST', '/user/sync')).toHaveLength(1));
    expect(requestsTo('POST', '/user/sync')[0].body.changedListIds).toEqual(['b-all', 'b-fav']);
  });
});
