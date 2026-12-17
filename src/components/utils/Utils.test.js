import {
  decodeTitle,
  displayTitle,
  formatDate,
  formatTime,
  getAllListItems,
  getFinishedOn,
  getListsForTab,
  isAllContentList,
  isBook,
  isGame,
  isMovie,
  itemToApi,
  listToString,
  tabToApi,
  tabToListObjects,
  todayIsoDate,
} from './Utils';

describe('formatDate', () => {
  it.each([
    ['2022-09-28', '28.09.2022'],
    ['2000-01-01', '01.01.2000'],
    ['1999-12-31', '31.12.1999'],
    ['2024-02-29', '29.02.2024'],
    ['2023-10-23T18:13:23.3915091', '23.10.2023'],
  ])('formats %s as %s regardless of timezone', (input, expected) => {
    expect(formatDate(input)).toBe(expected);
  });

  it('returns "Invalid date" for null and unparsable values', () => {
    expect(formatDate(null)).toBe('Invalid date');
    expect(formatDate('not a date')).toBe('Invalid date');
  });

  it('formats today when called without a date', () => {
    const [year, month, day] = todayIsoDate().split('-');
    expect(formatDate(undefined)).toBe(`${day}.${month}.${year}`);
  });
});

describe('todayIsoDate', () => {
  it('returns the local date as YYYY-MM-DD', () => {
    const now = new Date();
    expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(todayIsoDate()).toBe(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    );
  });
});

describe('tabToApi', () => {
  it.each([
    ['BOOK_LIST', 'book'],
    ['MOVIE_LIST', 'movie'],
    ['GAME_LIST', 'game'],
    ['UNKNOWN', ''],
  ])('maps %s to "%s"', (tab, api) => {
    expect(tabToApi(tab)).toBe(api);
  });
});

describe('tabToListObjects', () => {
  const response = {
    bookWithUserDetailsDtos: ['b'],
    movieWithUserDetailsDtos: ['m'],
    gameWithUserDetailsDtos: ['g'],
  };

  it('picks the DTO array for the tab', () => {
    expect(tabToListObjects(response, 'BOOK_LIST')).toEqual(['b']);
    expect(tabToListObjects(response, 'MOVIE_LIST')).toEqual(['m']);
    expect(tabToListObjects(response, 'GAME_LIST')).toEqual(['g']);
  });
});

describe('isAllContentList', () => {
  it('prefers the normalized allContentList flag', () => {
    expect(isAllContentList({ allContentList: false, allBooksList: true, listType: 'BOOK_LIST' })).toBe(false);
  });

  it.each([
    [{ listType: 'BOOK_LIST', allBooksList: true }, true],
    [{ listType: 'MOVIE_LIST', allMoviesList: true }, true],
    [{ listType: 'GAME_LIST', allGamesList: false }, false],
  ])('reads the per-type flag from server lists', (list, expected) => {
    expect(isAllContentList(list)).toBe(expected);
  });
});

describe('getListsForTab', () => {
  const serverLists = [
    {
      id: 1,
      name: 'All books',
      listType: 'BOOK_LIST',
      allBooksList: true,
      bookWithUserDetailsDtos: [{ id: 'a' }, { id: 'b' }],
    },
    { id: 2, name: 'Empty', listType: 'BOOK_LIST', allBooksList: false, bookWithUserDetailsDtos: [] },
    { id: 3, name: 'Movies', listType: 'MOVIE_LIST', allMoviesList: true, movieWithUserDetailsDtos: [{ id: 'm' }] },
  ];

  it('returns normalized lists of the tab only', () => {
    expect(getListsForTab(serverLists, 'BOOK_LIST')).toEqual([
      {
        id: 1,
        name: 'All books',
        items: 2,
        allItems: [{ id: 'a' }, { id: 'b' }],
        listType: 'BOOK_LIST',
        allContentList: true,
      },
      { id: 2, name: 'Empty', items: 0, allItems: [], listType: 'BOOK_LIST', allContentList: false },
    ]);
  });

  it('returns an empty array for missing input', () => {
    expect(getListsForTab(undefined, 'BOOK_LIST')).toEqual([]);
  });
});

describe('getAllListItems', () => {
  it('reads normalized or server item arrays', () => {
    expect(getAllListItems({ allItems: [1] })).toEqual([1]);
    expect(getAllListItems({ bookWithUserDetailsDtos: [2] })).toEqual([2]);
    expect(getAllListItems({ movieWithUserDetailsDtos: [3] })).toEqual([3]);
    expect(getAllListItems({ gameWithUserDetailsDtos: [4] })).toEqual([4]);
  });
});

describe('item type detection', () => {
  it('recognizes items by id source or type-specific fields', () => {
    expect(isBook({ id: 'https://lubimyczytac.pl/ksiazka/1' })).toBeTruthy();
    expect(isBook({ id: 'x', numberOfPages: 10 })).toBeTruthy();
    expect(isMovie({ id: 'https://www.filmweb.pl/film/1' })).toBeTruthy();
    expect(isGame({ id: 'x', studio: 'CDPR' })).toBeTruthy();
    expect(isGame({ id: 'https://lubimyczytac.pl/ksiazka/1' })).toBeFalsy();
  });

  it('maps items to their API name', () => {
    expect(itemToApi({ id: 'https://lubimyczytac.pl/ksiazka/1' })).toBe('book');
    expect(itemToApi({ id: 'https://www.filmweb.pl/film/1' })).toBe('movie');
    expect(itemToApi({ id: 'https://www.gry-online.pl/gry/1' })).toBe('game');
    expect(itemToApi({ id: 'other' })).toBe('');
  });
});

describe('getFinishedOn', () => {
  it('returns whichever finish date the item type uses', () => {
    expect(getFinishedOn({ readOn: '2024-01-01' })).toBe('2024-01-01');
    expect(getFinishedOn({ watchedOn: '2024-02-01' })).toBe('2024-02-01');
    expect(getFinishedOn({ finishedOn: '2024-03-01' })).toBe('2024-03-01');
    expect(getFinishedOn({})).toBeUndefined();
  });
});

describe('formatTime', () => {
  it.each([
    [45, '45min'],
    [60, '1h 0min'],
    [135, '2h 15min'],
  ])('formats %i minutes as %s', (minutes, expected) => {
    expect(formatTime(minutes)).toBe(expected);
  });
});

describe('listToString', () => {
  it('joins with commas', () => {
    expect(listToString(['a', 'b', 'c'])).toBe('a, b, c');
    expect(listToString([])).toBe('');
  });
});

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

describe('displayTitle', () => {
  it('prefers the Polish title', () => {
    expect(displayTitle({ title: 'Org', polishTitle: 'Polski%20tytu%C5%82' })).toBe('Polski tytuł');
    expect(displayTitle({ title: '50% off' })).toBe('50% off');
  });
});
