// Shapes mirror what the backend returns from POST /user/lists (allLists).

export function book(n, extra = {}) {
  return {
    id: `https://lubimyczytac.pl/ksiazka/${n}/book-${n}`,
    title: `Book ${n}`,
    author: `Author ${n}`,
    numberOfPages: 100 + n,
    lubimyCzytacUrl: `https://lubimyczytac.pl/ksiazka/${n}/book-${n}`,
    webImageUrl: `https://img/${n}.jpg`,
    datePublished: '2020-01-01',
    ...extra,
  };
}

export function movie(n, extra = {}) {
  return {
    id: `https://www.filmweb.pl/film/movie-${n}`,
    title: `Movie org ${n}`,
    polishTitle: `Film ${n}`,
    filmwebUrl: `https://www.filmweb.pl/film/movie-${n}`,
    plotLocal: `Plot ${n}`,
    genreList: ['Drama'],
    countryList: ['PL'],
    runtimeMins: 90,
    ...extra,
  };
}

export function game(n, extra = {}) {
  return {
    id: `https://www.gry-online.pl/gry/game-${n}`,
    title: `Game ${n}`,
    studio: `Studio ${n}`,
    gryOnlineUrl: `https://www.gry-online.pl/gry/game-${n}`,
    gamePlatform: ['PC'],
    genreList: ['RPG'],
    ...extra,
  };
}

export function range(count, factory) {
  return Array.from({ length: count }, (_, i) => factory(i + 1));
}

export function buildLists() {
  const allBooks = range(35, (n) => book(n));
  return [
    {
      id: 'b-all',
      name: 'Wszystkie książki',
      listType: 'BOOK_LIST',
      allBooksList: true,
      bookWithUserDetailsDtos: allBooks,
    },
    {
      id: 'b-fav',
      name: 'Ulubione',
      listType: 'BOOK_LIST',
      allBooksList: false,
      bookWithUserDetailsDtos: [allBooks[1], allBooks[4]],
    },
    {
      id: 'm-all',
      name: 'Wszystkie filmy',
      listType: 'MOVIE_LIST',
      allMoviesList: true,
      movieWithUserDetailsDtos: range(3, (n) => movie(n)),
    },
    {
      id: 'g-all',
      name: 'Wszystkie gry',
      listType: 'GAME_LIST',
      allGamesList: true,
      gameWithUserDetailsDtos: range(2, (n) => game(n)),
    },
  ];
}

export function todayIsoDateForTest() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
