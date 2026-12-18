import { fireEvent, render, screen } from '@testing-library/react';
import DetailedWindow from './DetailedWindow';
import { book as serverBook, game as serverGame, movie as serverMovie } from '../../../test/fixtures';
import { normalizeItem } from '../../../state/normalize';
import { TaskStatusProvider } from '../../../state/TaskStatusContext';

function renderDetails(item) {
  return render(
    <DetailedWindow
      item={item}
      tabLists={[]}
      updateItem={vi.fn()}
      addItemToListId={vi.fn()}
      removeItemFromListId={vi.fn()}
      closeDetails={vi.fn()}
    />,
    { wrapper: TaskStatusProvider },
  );
}

const book = (n, extra) => normalizeItem(serverBook(n, extra), 'BOOK_LIST');
const movie = (n, extra) => normalizeItem(serverMovie(n, extra), 'MOVIE_LIST');
const game = (n, extra) => normalizeItem(serverGame(n, extra), 'GAME_LIST');

// Each value is rendered right before its label (see DetailedField).
function field(label) {
  return screen.getByText(label, { selector: '.description' }).previousSibling.textContent;
}

describe('DetailedWindow', () => {
  it('shows a book with its series and reading date', () => {
    renderDetails(
      book(1, {
        publisher: 'Znak',
        series: { name: 'Cantos', position: 2 },
        readOn: '2024-05-01',
        description: 'Opis 1',
      }),
    );

    expect(screen.getByRole('link', { name: 'Book 1' })).toHaveAttribute('href', book(1).lubimyCzytacUrl);
    expect(screen.getByRole('img')).toHaveAttribute('alt', 'Book cover');
    expect(field('Autor')).toBe('Author 1');
    expect(field('Premiera')).toBe('01.01.2020');
    expect(field('Strony')).toBe('101');
    expect(field('Seria')).toBe('Cantos (tom 2)');
    expect(field('Przeczytano')).toBe('01.05.2024');
    expect(field('Opis')).toBe('Opis 1');
    expect(screen.getByDisplayValue('Format...')).toBeInTheDocument();
  });

  it('hides the optional book rows', () => {
    renderDetails(book(1));

    expect(field('Autor')).toBe('Author 1');
    expect(screen.queryByText('Seria')).not.toBeInTheDocument();
    expect(screen.queryByText('Przeczytano')).not.toBeInTheDocument();
  });

  it('shows a movie with its length, or the seasons of a series', () => {
    const { unmount } = renderDetails(movie(1, { releaseDate: '2010-03-04', imDbRating: 8, imDbRatingVotes: 100 }));

    expect(screen.getByRole('link', { name: 'Film 1' })).toHaveAttribute('href', movie(1).filmwebUrl);
    expect(field('Oryginalny tytuł')).toBe('Movie org 1');
    expect(field('Długość')).toBe('1h 30min');
    expect(field('Ocena')).toBe('8 / 100');
    expect(field('Gatunek')).toBe('Drama');
    expect(field('Opis')).toBe('Plot 1');
    // Movies have no variant (format/platform) to choose.
    expect(document.querySelector('select.select-wrapper')).toBeNull();
    unmount();

    renderDetails(movie(2, { seriesInfo: { seasonsCount: 3, allEpisodesCount: 30 } }));
    expect(field('Serial')).toBe('3 sezony, 30 odcinków');
    expect(screen.queryByText('Długość')).not.toBeInTheDocument();
  });

  it('shows a game with its platforms', () => {
    renderDetails(game(1, { ratingValue: 9, ratingCount: 50, gamePlatform: ['PC', 'PS5'] }));

    expect(screen.getByRole('link', { name: 'Game 1' })).toHaveAttribute('href', game(1).gryOnlineUrl);
    expect(field('Studio')).toBe('Studio 1');
    expect(field('Ocena')).toBe('9 / 50');
    expect(field('Platformy')).toBe('PC, PS5');
    expect(screen.getByDisplayValue('Platforma...')).toBeInTheDocument();
  });

  it('hides rows without a value instead of showing placeholders', () => {
    renderDetails(
      game(1, { releaseDate: undefined, ratingValue: undefined, ratingCount: undefined, gamePlatform: [], publisher: null }),
    );

    expect(field('Studio')).toBe('Studio 1');
    expect(screen.queryByText('Premiera')).not.toBeInTheDocument();
    expect(screen.queryByText('Ocena')).not.toBeInTheDocument();
    expect(screen.queryByText('Platformy')).not.toBeInTheDocument();
    expect(screen.queryByText('Wydawca')).not.toBeInTheDocument();
    expect(screen.queryByText(/undefined/)).not.toBeInTheDocument();
  });

  it('shows a placeholder instead of a missing or broken cover, and no empty description', () => {
    renderDetails(game(1, { description: '' }));

    expect(screen.getByRole('img', { name: 'game cover – brak okładki' })).toBeInTheDocument();
    expect(screen.queryByText('Opis')).not.toBeInTheDocument();
  });

  it('switches to the placeholder when the cover fails to load', () => {
    renderDetails(book(1));

    fireEvent.error(screen.getByRole('img', { name: 'Book cover' }));
    expect(screen.getByRole('img', { name: 'Book cover – brak okładki' })).toBeInTheDocument();
  });

  it('shows a rating without the number of votes', () => {
    renderDetails(movie(1, { imDbRating: 7.5, imDbRatingVotes: null }));
    expect(field('Ocena')).toBe('7.5');
  });

  it('renders nothing for an unknown item', () => {
    const { container } = renderDetails({ id: 'other' });
    expect(container).toBeEmptyDOMElement();
  });
});
