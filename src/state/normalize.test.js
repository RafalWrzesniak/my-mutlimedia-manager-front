import { decodeTitle, listsOfTab, normalizeItem, normalizeItems, toServerItem } from './normalize';
import { book, buildLists, game, movie } from '../test/fixtures';

describe('decodeTitle', () => {
  it('decodes URL-encoded titles', () => {
    expect(decodeTitle('Ogniem%20i%20mieczem')).toBe('Ogniem i mieczem');
    expect(decodeTitle('Plain')).toBe('Plain');
  });

  it('keeps titles that are not valid URL encoding', () => {
    expect(decodeTitle('100% Wolf')).toBe('100% Wolf');
  });

  it('passes non-strings through', () => {
    expect(decodeTitle(undefined)).toBeUndefined();
  });
});

describe('normalizeItem', () => {
  it.each([
    ['book', book(1, { readOn: '2024-01-01' }), 'BOOK_LIST', 'readOn', 'Book 1'],
    ['movie', movie(1, { watchedOn: '2024-01-01' }), 'MOVIE_LIST', 'watchedOn', 'Film 1'],
    ['game', game(1, { finishedOn: '2024-01-01' }), 'GAME_LIST', 'finishedOn', 'Game 1'],
  ])('gives a %s its type, display title and one finish date', (_, serverItem, listType, finishedKey, title) => {
    const item = normalizeItem(serverItem, listType);

    expect(item).toMatchObject({ id: serverItem.id, type: listType, displayTitle: title, finishedOn: '2024-01-01' });
    if (finishedKey !== 'finishedOn') expect(item).not.toHaveProperty(finishedKey);
  });

  it('decodes the title and has no finish date for an unfinished item', () => {
    const item = normalizeItem(movie(1, { polishTitle: 'Polski%20tytu%C5%82' }), 'MOVIE_LIST');

    expect(item.displayTitle).toBe('Polski tytuł');
    expect(item.finishedOn).toBeNull();
  });

  it('returns the same objects for the same server data', () => {
    const serverItems = [book(1), book(2)];

    expect(normalizeItems(serverItems, 'BOOK_LIST')).toBe(normalizeItems(serverItems, 'BOOK_LIST'));
    expect(normalizeItem(serverItems[0], 'BOOK_LIST')).toBe(normalizeItems(serverItems, 'BOOK_LIST')[0]);
  });
});

describe('toServerItem', () => {
  it.each([
    ['book', book(1, { readOn: '2024-01-01' }), 'BOOK_LIST'],
    ['movie', movie(1, { watchedOn: '2024-01-01' }), 'MOVIE_LIST'],
    ['game', game(1, { finishedOn: '2024-01-01' }), 'GAME_LIST'],
    ['unfinished book', book(2), 'BOOK_LIST'],
  ])('turns a normalized %s back into the server shape', (_, serverItem, listType) => {
    expect(toServerItem(normalizeItem(serverItem, listType))).toEqual(serverItem);
  });

  it('stores a new finish date under the field of the item type', () => {
    const item = { ...normalizeItem(movie(1), 'MOVIE_LIST'), finishedOn: '2024-05-05' };

    expect(toServerItem(item)).toEqual({ ...movie(1), watchedOn: '2024-05-05' });
  });
});

describe('listsOfTab', () => {
  it('returns the lists of one tab in one shape', () => {
    const lists = buildLists();
    lists.push({ id: 'b-empty', name: 'Pusta', listType: 'BOOK_LIST', allBooksList: false });

    const tabLists = listsOfTab(lists, 'BOOK_LIST');

    expect(
      tabLists.map(({ id, name, listType, isAllList, items }) => [id, name, listType, isAllList, items.length]),
    ).toEqual([
      ['b-all', 'Wszystkie książki', 'BOOK_LIST', true, 35],
      ['b-fav', 'Ulubione', 'BOOK_LIST', false, 2],
      ['b-empty', 'Pusta', 'BOOK_LIST', false, 0],
    ]);
    expect(tabLists[1].items[0]).toBe(tabLists[0].items[1]);
    expect(tabLists[0].items[0]).toMatchObject({ type: 'BOOK_LIST', displayTitle: 'Book 1' });
  });
});
