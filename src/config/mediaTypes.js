import { PiBooksDuotone } from 'react-icons/pi';
import { BiCameraMovie } from 'react-icons/bi';
import { IoGameControllerOutline } from 'react-icons/io5';


const BOOK = {
  listType: 'BOOK_LIST',
  api: 'book',
  label: 'Książki',
  icon: PiBooksDuotone,
  itemsKey: 'bookWithUserDetailsDtos',
  allListKey: 'allBooksList',
  urlKey: 'lubimyCzytacUrl',
  finishedKey: 'readOn',
  tracksPlayedHours: false,
  names: { adding: 'książkę', failed: 'książki' },
  urlPlaceholder: 'https://lubimyczytac.pl/ksiazka/...',
  createPath: '/book/createBookUrl',
  imageAlt: 'Book cover',
  defaultSearchField: 'title',
  sortFields: [
    { value: 'createdOn', label: 'Utworzono' },
    { value: 'title', label: 'Tytuł' },
    { value: 'datePublished', label: 'Premiera' },
    { value: 'readOn', label: 'Przeczytano' },
    { value: 'numberOfPages', label: 'Strony' },
    { value: 'updatedOn', label: 'Edytowano' },
  ],
  searchFields: [
    { value: 'title', label: 'Tytuł' },
    { value: 'description', label: 'Opis' },
    { value: 'publisher', label: 'Wydawca' },
    { value: 'category', label: 'Kategoria' },
    { value: 'author', label: 'Autor' },
    { value: 'bookFormat', label: 'Format' },
    { value: 'series', label: 'Seria' },
  ],
  variant: {
    itemField: 'bookFormat',
    param: 'bookFormat',
    savePath: '/book/format',
    saveIdParam: 'bookId',
    chooseLabel: 'Wybierz format',
    placeholder: 'Format...',
    saveError: 'Nie udało się zapisać formatu książki',
    options: [
      { value: 'Paper', label: 'Papier' },
      { value: 'Digital', label: 'E-book' },
    ],
  },
  detailFields: [
    { label: 'Autor', value: (book) => book.author },
    { label: 'Premiera', value: (book) => book.datePublished, format: 'date' },
    { label: 'Strony', value: (book) => book.numberOfPages },
    { label: 'Wydawnictwo', value: (book) => book.publisher },
    {
      label: 'Seria',
      value: (book) => `${book.series.name} (tom ${book.series.position})`,
      when: (book) => !!book.series,
    },
    { label: 'Przeczytano', value: (book) => book.readOn, format: 'date', when: (book) => !!book.readOn },
  ],
  descriptionKey: 'description',
  matches: (item) => item.id.includes('lubimyczytac') || item.lubimyCzytacUrl || item.numberOfPages,
};

const MOVIE = {
  listType: 'MOVIE_LIST',
  api: 'movie',
  label: 'Filmy',
  icon: BiCameraMovie,
  itemsKey: 'movieWithUserDetailsDtos',
  allListKey: 'allMoviesList',
  urlKey: 'filmwebUrl',
  finishedKey: 'watchedOn',
  tracksPlayedHours: false,
  names: { adding: 'film', failed: 'filmu' },
  urlPlaceholder: 'https://www.filmweb.pl/film/...',
  createPath: '/movie/create',
  imageAlt: 'movie cover',
  defaultSearchField: 'polishTitle',
  sortFields: [
    { value: 'createdOn', label: 'Utworzono' },
    { value: 'polishTitle', label: 'Tytuł' },
    { value: 'runtimeMins', label: 'Długość' },
    { value: 'releaseDate', label: 'Premiera' },
    { value: 'imDbRating', label: 'Ocena' },
    { value: 'imDbRatingVotes', label: 'Popularność' },
    { value: 'watchedOn', label: 'Oglądnięto' },
    { value: 'updatedOn', label: 'Edytowano' },
  ],
  searchFields: [
    { value: 'polishTitle', label: 'Tytuł' },
    { value: 'titleOrg', label: 'Tytuł org' },
    { value: 'plotLocal', label: 'Opis' },
    { value: 'genreList', label: 'Gatunek' },
    { value: 'countryList', label: 'Produkcja' },
  ],
  variant: undefined,
  detailFields: [
    { label: 'Oryginalny tytuł', value: (movie) => movie.title },
    { label: 'Premiera', value: (movie) => movie.releaseDate, format: 'date' },
    { label: 'Długość', value: (movie) => movie.runtimeMins, format: 'time', when: (movie) => !movie.seriesInfo },
    {
      label: 'Serial',
      value: (movie) =>
        `${movie.seriesInfo.seasonsCount} ${seasonsWord(movie.seriesInfo.seasonsCount)}, ${movie.seriesInfo.allEpisodesCount} odcinków`,
      when: (movie) => !!movie.seriesInfo,
    },
    { label: 'Ocena', value: (movie) => `${movie.imDbRating} / ${movie.imDbRatingVotes}` },
    { label: 'Gatunek', value: (movie) => movie.genreList, format: 'list' },
    { label: 'Produkcja', value: (movie) => movie.countryList, format: 'list' },
  ],
  descriptionKey: 'plotLocal',
  matches: (item) => item.id.includes('filmweb') || item.filmwebUrl || item.plotLocal,
};

const GAME = {
  listType: 'GAME_LIST',
  api: 'game',
  label: 'Gry',
  icon: IoGameControllerOutline,
  itemsKey: 'gameWithUserDetailsDtos',
  allListKey: 'allGamesList',
  urlKey: 'gryOnlineUrl',
  finishedKey: 'finishedOn',
  tracksPlayedHours: true,
  names: { adding: 'grę', failed: 'gry' },
  urlPlaceholder: 'https://www.gry-online.pl/gry/...',
  createPath: '/game/createGameUrl',
  imageAlt: 'game cover',
  defaultSearchField: 'title',
  sortFields: [
    { value: 'createdOn', label: 'Utworzono' },
    { value: 'title', label: 'Tytuł' },
    { value: 'releaseDate', label: 'Premiera' },
    { value: 'finishedOn', label: 'Ukończono' },
    { value: 'playedHours', label: 'Czas gry' },
    { value: 'ratingValue', label: 'Ocena' },
    { value: 'ratingCount', label: 'Popularność' },
    { value: 'updatedOn', label: 'Edytowano' },
  ],
  searchFields: [
    { value: 'title', label: 'Tytuł' },
    { value: 'description', label: 'Opis' },
    { value: 'publisher', label: 'Wydawca' },
    { value: 'studio', label: 'Studio' },
    { value: 'playModes', label: 'Tryb gry' },
    { value: 'gamePlatform', label: 'Platforma' },
    { value: 'userGamePlatform', label: 'Grano na' },
    { value: 'genreList', label: 'Gatunek' },
  ],
  variant: {
    itemField: 'userGamePlatform',
    param: 'gamePlatform',
    savePath: '/game/platform',
    saveIdParam: 'gameId',
    chooseLabel: 'Wybierz platformę',
    placeholder: 'Platforma...',
    saveError: 'Nie udało się zapisać platformy gry',
    options: [
      { value: 'PS5', label: 'PlayStation 5' },
      { value: 'PC', label: 'PC' },
    ],
  },
  detailFields: [
    { label: 'Studio', value: (game) => game.studio },
    { label: 'Premiera', value: (game) => game.releaseDate, format: 'date' },
    { label: 'Wydawca', value: (game) => game.publisher },
    { label: 'Ocena', value: (game) => `${game.ratingValue} / ${game.ratingCount}` },
    { label: 'Platformy', value: (game) => game.gamePlatform, format: 'list' },
    { label: 'Gatunek', value: (game) => game.genreList, format: 'list' },
  ],
  descriptionKey: 'description',
  matches: (item) => item.id.includes('gry-online') || item.gryOnlineUrl || item.studio,
};

export const MEDIA_TYPES = [BOOK, MOVIE, GAME];

const DETECTION_ORDER = [BOOK, MOVIE, GAME];

export function mediaTypeOf(listType) {
  return MEDIA_TYPES.find((type) => type.listType === listType);
}

export function mediaTypeByApi(api) {
  return MEDIA_TYPES.find((type) => type.api === api);
}

export function mediaTypeOfItem(item) {
  return DETECTION_ORDER.find((type) => type.matches(item));
}

function seasonsWord(count) {
  if (count > 1 && count < 5) {
    return 'sezony';
  }
  if (count >= 5) {
    return 'sezonów';
  }
  return 'sezon';
}
