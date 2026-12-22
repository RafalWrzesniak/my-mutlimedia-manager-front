// Characterization tests: they describe how the app behaves end to end today (UI + HTTP),
// so the App.jsx state refactor can be checked against them.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { server, http, HttpResponse, API, requestsTo } from './test/server';
import { cognito } from './test/cognitoMock';
import { book, buildLists, game, todayIsoDateForTest } from './test/fixtures';
import { TaskStatusProvider } from './state/TaskStatusContext';

vi.mock('amazon-cognito-identity-js', () => import('./test/cognitoMock'));

const user = userEvent.setup();

function mockDefaultApi(lists) {
  server.use(
    http.post(`${API}/user/lists`, () => HttpResponse.json({ allLists: lists })),
    http.post(`${API}/user/sync`, () => HttpResponse.json({})),
  );
}

async function loginAndLoad(lists = buildLists()) {
  mockDefaultApi(lists);
  const view = render(<App />, { wrapper: TaskStatusProvider });
  await user.type(await screen.findByLabelText('Adres email'), 'ala@example.com');
  await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
  await user.click(screen.getByRole('button', { name: 'Zaloguj' }));
  await screen.findByRole('button', { name: 'Wszystkie książki (35)' });
  return view;
}

// The details window is loaded lazily, so wait until it shows the item.
async function openDetails(title) {
  await user.click(screen.getByRole('button', { name: title }));
  await screen.findByRole('link', { name: title });
}

function sidebar() {
  return screen.getByRole('heading', { name: 'Moje listy' }).closest('.sidebar');
}

function shownTitles() {
  return [...document.querySelectorAll('.content .item-title')].map((el) => el.textContent);
}

function syncedLists() {
  return JSON.parse(localStorage.getItem('allUserLists'));
}

beforeEach(() => {
  cognito.reset();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('App', () => {
  it('shows the login form when there is no stored session', async () => {
    render(<App />, { wrapper: TaskStatusProvider });
    expect(await screen.findByRole('heading', { name: 'Logowanie' })).toBeInTheDocument();
  });

  it('restores a stored session without showing the login form', async () => {
    mockDefaultApi(buildLists());
    cognito.storeSession('Ala');
    render(<App />, { wrapper: TaskStatusProvider });

    expect(await screen.findByRole('button', { name: 'Wszystkie książki (35)' })).toBeInTheDocument();
    expect(screen.getByText('Ala')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Logowanie' })).not.toBeInTheDocument();
    expect(cognito.signIn).not.toHaveBeenCalled();
  });

  describe('logging out', () => {
    it('ends the Cognito session, shows the login form and removes the user data from the device', async () => {
      localStorage.setItem('savedShowTitle', 'false');
      await loginAndLoad();
      localStorage.setItem('registrationPending', 'true');
      localStorage.setItem('authorizationBearer', 'old-token');
      expect(syncedLists()).not.toBeNull();

      await user.click(screen.getByRole('button', { name: 'Wyloguj' }));

      expect(await screen.findByRole('heading', { name: 'Logowanie' })).toBeInTheDocument();
      expect(cognito.signOut).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Ala')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Wyloguj' })).not.toBeInTheDocument();
      expect(screen.getByText('Wylogowano')).toBeInTheDocument();
      for (const key of ['allUserLists', 'allUserListsOwner', 'syncTimestamp', 'syncLastModifiedLists', 'registrationPending', 'authorizationBearer']) {
        expect(localStorage.getItem(key)).toBeNull();
      }
      // A display preference, not the user's data.
      expect(localStorage.getItem('savedShowTitle')).toBe('false');
    });

    it('does not show or send the previous user lists to the next user', async () => {
      await loginAndLoad();
      await user.click(screen.getByRole('button', { name: 'Wyloguj' }));
      await screen.findByRole('heading', { name: 'Logowanie' });

      cognito.nextUser = 'Ola';
      mockDefaultApi(buildLists().slice(0, 1));
      await user.type(screen.getByLabelText('Adres email'), 'ola@example.com');
      await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
      await user.click(screen.getByRole('button', { name: 'Zaloguj' }));

      expect(await screen.findByText('Ola')).toBeInTheDocument();
      const lastSync = requestsTo('POST', '/user/lists').at(-1).body;
      expect(lastSync.syncInfo.syncTimestamp).toBeNull();
      expect(lastSync.currentLists).toEqual({ bookLists: [], movieLists: [], gameLists: [] });
    });
  });

  describe('after login', () => {
    it('loads the lists and shows the first page of the first book list', async () => {
      await loginAndLoad();

      expect(screen.getByText('Ala')).toBeInTheDocument();
      expect(within(sidebar()).getByRole('button', { name: 'Ulubione (2)' })).toBeInTheDocument();
      expect(shownTitles()).toHaveLength(30);
      expect(shownTitles()[0]).toBe('Book 1');
      expect(screen.getByText('1 / 2')).toBeInTheDocument();
      expect(requestsTo('POST', '/user/lists')[0].body).toEqual({
        syncInfo: { syncTimestamp: null, changedListIds: null },
        currentLists: { bookLists: [], movieLists: [], gameLists: [] },
      });
      expect(syncedLists()).toHaveLength(4);
    });

    it('pages through the default list locally, without a request', async () => {
      await loginAndLoad();

      await user.click(screen.getByRole('button', { name: 'Dalej' }));

      expect(shownTitles()).toEqual(['Book 31', 'Book 32', 'Book 33', 'Book 34', 'Book 35']);
      expect(requestsTo('GET', '/book/list')).toHaveLength(0);
    });

    it('does not show or send the lists of an expired session to another user', async () => {
      await loginAndLoad();
      cognito.dropSession();
      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');
      await screen.findByRole('heading', { name: 'Logowanie' });

      cognito.nextUser = 'Ola';
      let releaseResponse;
      server.use(http.post(`${API}/user/lists`, async () => {
        await new Promise((resolve) => { releaseResponse = resolve; });
        return HttpResponse.json({ allLists: buildLists().slice(0, 1) });
      }));
      await user.type(screen.getByLabelText('Adres email'), 'ola@example.com');
      await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
      await user.click(screen.getByRole('button', { name: 'Zaloguj' }));

      await vi.waitFor(() => expect(releaseResponse).toBeDefined());
      // While Ola waits for the server, nothing of Ala's is on screen or in the request.
      expect(screen.queryByRole('button', { name: 'Wszystkie książki (35)' })).not.toBeInTheDocument();
      expect(screen.queryByText('Book 1')).not.toBeInTheDocument();
      const lastSync = requestsTo('POST', '/user/lists').at(-1).body;
      expect(lastSync.syncInfo.syncTimestamp).toBeNull();
      expect(lastSync.currentLists).toEqual({ bookLists: [], movieLists: [], gameLists: [] });
      releaseResponse();
      expect(await screen.findByText('Ola')).toBeInTheDocument();
      expect(localStorage.getItem('allUserListsOwner')).toBe('sub-Ola');
    });

    it('shows the cached lists at once and sends them when the same user comes back', async () => {
      await loginAndLoad();
      cognito.dropSession();
      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');
      await screen.findByRole('heading', { name: 'Logowanie' });

      await user.type(screen.getByLabelText('Adres email'), 'ala@example.com');
      await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
      await user.click(screen.getByRole('button', { name: 'Zaloguj' }));

      await screen.findByRole('button', { name: 'Wszystkie książki (35)' });
      const lastSync = requestsTo('POST', '/user/lists').at(-1).body;
      expect(lastSync.syncInfo.syncTimestamp).not.toBeNull();
      expect(lastSync.currentLists.bookLists.length).toBeGreaterThan(0);
    });

    it('keeps local paging after switching lists in the sidebar', async () => {
      await loginAndLoad();

      await user.click(screen.getByRole('button', { name: 'Ulubione (2)' }));
      await user.click(screen.getByRole('button', { name: 'Wszystkie książki (35)' }));
      await user.click(screen.getByRole('button', { name: 'Dalej' }));

      expect(shownTitles()).toEqual(['Book 31', 'Book 32', 'Book 33', 'Book 34', 'Book 35']);
      expect(requestsTo('GET', '/book/list')).toHaveLength(0);
    });

    it('does not show or send the lists of an expired session to another user', async () => {
      await loginAndLoad();
      cognito.dropSession();
      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');
      await screen.findByRole('heading', { name: 'Logowanie' });

      cognito.nextUser = 'Ola';
      let releaseResponse;
      server.use(http.post(`${API}/user/lists`, async () => {
        await new Promise((resolve) => { releaseResponse = resolve; });
        return HttpResponse.json({ allLists: buildLists().slice(0, 1) });
      }));
      await user.type(screen.getByLabelText('Adres email'), 'ola@example.com');
      await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
      await user.click(screen.getByRole('button', { name: 'Zaloguj' }));

      await vi.waitFor(() => expect(releaseResponse).toBeDefined());
      // While Ola waits for the server, nothing of Ala's is on screen or in the request.
      expect(screen.queryByRole('button', { name: 'Wszystkie książki (35)' })).not.toBeInTheDocument();
      expect(screen.queryByText('Book 1')).not.toBeInTheDocument();
      const lastSync = requestsTo('POST', '/user/lists').at(-1).body;
      expect(lastSync.syncInfo.syncTimestamp).toBeNull();
      expect(lastSync.currentLists).toEqual({ bookLists: [], movieLists: [], gameLists: [] });
      releaseResponse();
      expect(await screen.findByText('Ola')).toBeInTheDocument();
      expect(localStorage.getItem('allUserListsOwner')).toBe('sub-Ola');
    });

    it('shows the cached lists at once and sends them when the same user comes back', async () => {
      await loginAndLoad();
      cognito.dropSession();
      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');
      await screen.findByRole('heading', { name: 'Logowanie' });

      await user.type(screen.getByLabelText('Adres email'), 'ala@example.com');
      await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
      await user.click(screen.getByRole('button', { name: 'Zaloguj' }));

      await screen.findByRole('button', { name: 'Wszystkie książki (35)' });
      const lastSync = requestsTo('POST', '/user/lists').at(-1).body;
      expect(lastSync.syncInfo.syncTimestamp).not.toBeNull();
      expect(lastSync.currentLists.bookLists.length).toBeGreaterThan(0);
    });

    it('switches lists in the sidebar', async () => {
      await loginAndLoad();

      await user.click(screen.getByRole('button', { name: 'Ulubione (2)' }));

      expect(shownTitles()).toEqual(['Book 2', 'Book 5']);
      expect(screen.queryByText(/\/ 2/)).not.toBeInTheDocument();
    });

    it('switches tabs', async () => {
      await loginAndLoad();

      await user.click(screen.getByText('Filmy'));

      expect(within(sidebar()).getByRole('button', { name: 'Wszystkie filmy (3)' })).toBeInTheDocument();
      expect(shownTitles()).toEqual(['Film 1', 'Film 2', 'Film 3']);
    });

    it('sorts on the server', async () => {
      await loginAndLoad();
      server.use(
        http.get(`${API}/book/list`, () =>
          HttpResponse.json({ productsNumber: 1, bookWithUserDetailsDtos: [book(99)] }),
        ),
      );

      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');

      await vi.waitFor(() => expect(shownTitles()).toEqual(['Book 99']));
      expect(requestsTo('GET', '/book/list')[0].params).toEqual({
        listId: 'b-all',
        direction: 'ASC',
        sortKey: 'title',
        page: '0',
        pageSize: '30',
      });
    });

    it('searches on the server after at least two characters', async () => {
      await loginAndLoad();
      server.use(
        http.get(`${API}/book/list`, () =>
          HttpResponse.json({ productsNumber: 1, bookWithUserDetailsDtos: [book(7)] }),
        ),
      );

      await user.type(screen.getByPlaceholderText('Wyszukiwanie...'), 'Bo');

      await vi.waitFor(() => expect(shownTitles()).toEqual(['Book 7']));
      const searches = requestsTo('GET', '/book/list');
      expect(searches[searches.length - 1].params).toMatchObject({ propertyName: 'title', value: 'Bo' });
    });

    it('shows recently finished items, newest first, and toggles back', async () => {
      const lists = buildLists();
      lists[0].bookWithUserDetailsDtos[2].readOn = '2024-01-01';
      lists[0].bookWithUserDetailsDtos[6].readOn = '2024-06-01';
      await loginAndLoad(lists);

      await user.click(screen.getByRole('button', { name: 'Ostatnie' }));
      expect(shownTitles()).toEqual(['Book 7', 'Book 3']);

      await user.click(screen.getByRole('button', { name: 'Ostatnie' }));
      expect(shownTitles()).toHaveLength(30);
    });

    it('creates a list', async () => {
      await loginAndLoad();
      server.use(
        http.post(`${API}/book/list`, () =>
          HttpResponse.json({ id: 'b-new', name: 'Nowa', listType: 'BOOK_LIST', bookWithUserDetailsDtos: [] }),
        ),
      );

      await user.click(within(sidebar()).getByRole('button', { name: 'Dodaj' }));
      const dialog = screen.getByRole('dialog');
      await user.type(within(dialog).getByRole('textbox'), 'Nowa');
      await user.click(within(dialog).getByRole('button', { name: 'Dodaj' }));

      expect(await within(sidebar()).findByRole('button', { name: 'Nowa' })).toBeInTheDocument();
      expect(requestsTo('POST', '/book/list')[0].params).toEqual({ listName: 'Nowa' });
      await vi.waitFor(() => expect(requestsTo('POST', '/user/sync')).toHaveLength(1));
      expect(requestsTo('POST', '/user/sync')[0].body.changedListIds).toEqual(['b-new']);
    });

    it('removes a list after the server confirms it', async () => {
      await loginAndLoad();
      server.use(http.delete(`${API}/book/list`, () => new HttpResponse(null, { status: 204 })));

      await user.click(screen.getByRole('button', { name: 'Ulubione (2)' }));
      await user.click(within(sidebar()).getByRole('button', { name: 'Usuń' }));
      await user.click(within(screen.getByRole('dialog', { name: 'Usunąć listę „Ulubione”?' })).getByRole('button', { name: 'Usuń' }));

      await vi.waitFor(() =>
        expect(within(sidebar()).queryByRole('button', { name: 'Ulubione (2)' })).not.toBeInTheDocument(),
      );
      expect(requestsTo('DELETE', '/book/list')[0].params).toEqual({ listId: 'b-fav' });
      expect(shownTitles()).toHaveLength(30);
    });

    it('keeps a list when the server fails to remove it', async () => {
      await loginAndLoad();
      server.use(http.delete(`${API}/book/list`, () => new HttpResponse(null, { status: 500 })));

      await user.click(screen.getByRole('button', { name: 'Ulubione (2)' }));
      await user.click(within(sidebar()).getByRole('button', { name: 'Usuń' }));
      await user.click(within(screen.getByRole('dialog', { name: 'Usunąć listę „Ulubione”?' })).getByRole('button', { name: 'Usuń' }));

      expect(await screen.findByText('Nie udało się usunąć listy "Ulubione"')).toBeInTheDocument();
      expect(within(sidebar()).getByRole('button', { name: 'Ulubione (2)' })).toBeInTheDocument();
    });

    it('renames a list with Enter and reports it once the server confirms', async () => {
      await loginAndLoad();
      server.use(http.post(`${API}/book/list/rename`, () => HttpResponse.json({})));

      await user.click(screen.getByRole('button', { name: 'Ulubione (2)' }));
      await user.click(within(sidebar()).getByRole('button', { name: 'Edytuj' }));
      const input = within(screen.getByRole('dialog')).getByRole('textbox');
      await user.clear(input);
      await user.type(input, 'Moje & najlepsze{Enter}');

      expect(await within(sidebar()).findByRole('button', { name: 'Moje & najlepsze (2)' })).toBeInTheDocument();
      expect(screen.getByText("Zmieniłeś nazwę listy z 'Ulubione' na 'Moje & najlepsze'")).toBeInTheDocument();
      expect(requestsTo('POST', '/book/list/rename')[0].params).toEqual({
        listId: 'b-fav',
        newListName: 'Moje & najlepsze',
      });
    });

    it('keeps the list name when the server rejects a rename', async () => {
      await loginAndLoad();
      server.use(http.post(`${API}/book/list/rename`, () => new HttpResponse(null, { status: 500 })));

      await user.click(screen.getByRole('button', { name: 'Ulubione (2)' }));
      await user.click(within(sidebar()).getByRole('button', { name: 'Edytuj' }));
      const input = within(screen.getByRole('dialog')).getByRole('textbox');
      await user.clear(input);
      await user.type(input, 'Inna{Enter}');

      expect(await screen.findByText("Nie udało się zmienić nazwy listy z 'Ulubione' na 'Inna'")).toBeInTheDocument();
      expect(within(sidebar()).getByRole('button', { name: 'Ulubione (2)' })).toBeInTheDocument();
    });

    it('does not create a list or an item without input', async () => {
      await loginAndLoad();

      await user.click(within(sidebar()).getByRole('button', { name: 'Dodaj' }));
      expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Dodaj' })).toBeDisabled();
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Anuluj' }));

      await user.click(screen.getAllByRole('button', { name: 'Dodaj' }).find((b) => !sidebar().contains(b)));
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByRole('button', { name: 'Dodaj' })).toBeDisabled();
      await user.type(within(dialog).getByRole('textbox'), '   {Enter}');
      expect(requestsTo('POST', '/book/createBookUrl')).toHaveLength(0);
    });

    it('creates a list with a trimmed name and starts each dialog empty with the field focused', async () => {
      await loginAndLoad();
      server.use(
        http.post(`${API}/book/list`, () =>
          HttpResponse.json({ id: 'b-new', name: 'Nowa', listType: 'BOOK_LIST', bookWithUserDetailsDtos: [] }),
        ),
      );

      await user.click(within(sidebar()).getByRole('button', { name: 'Dodaj' }));
      expect(screen.getByRole('dialog', { name: 'Dodaj nową listę' })).toBeInTheDocument();
      await vi.waitFor(() => expect(within(screen.getByRole('dialog')).getByRole('textbox')).toHaveFocus());
      await user.keyboard('  Nowa  {Enter}');
      expect(await within(sidebar()).findByRole('button', { name: 'Nowa' })).toBeInTheDocument();
      expect(requestsTo('POST', '/book/list')[0].params).toEqual({ listName: 'Nowa' });

      await user.click(within(sidebar()).getByRole('button', { name: 'Dodaj' }));
      expect(within(screen.getByRole('dialog')).getByRole('textbox')).toHaveValue('');
    });

    it('opens the rename dialog with the current name and needs a different one', async () => {
      await loginAndLoad();

      await user.click(screen.getByRole('button', { name: 'Ulubione (2)' }));
      await user.click(within(sidebar()).getByRole('button', { name: 'Edytuj' }));
      const dialog = screen.getByRole('dialog', { name: 'Zmień nazwę listy' });
      expect(within(dialog).getByRole('textbox')).toHaveValue('Ulubione');
      await vi.waitFor(() => expect(within(dialog).getByRole('textbox')).toHaveFocus());
      expect(within(dialog).getByRole('button', { name: 'Zmień' })).toBeDisabled();

      await user.type(within(dialog).getByRole('textbox'), '  ');
      expect(within(dialog).getByRole('button', { name: 'Zmień' })).toBeDisabled();
    });

    it('names the site of the link and offers no extra list by default', async () => {
      await loginAndLoad();

      await user.click(screen.getAllByRole('button', { name: 'Dodaj' }).find((b) => !sidebar().contains(b)));
      const dialog = screen.getByRole('dialog', { name: 'Dodaj nowy element' });

      expect(within(dialog).getByLabelText('Link do książki z lubimyczytac.pl')).toHaveAttribute('placeholder', 'https://lubimyczytac.pl/ksiazka/...');
      expect(within(dialog).getByLabelText('Dodaj też do listy:')).toHaveDisplayValue('—');
    });

    it('asks for a full link instead of adding an item from text that is not a URL', async () => {
      await loginAndLoad();

      await user.click(screen.getAllByRole('button', { name: 'Dodaj' }).find((b) => !sidebar().contains(b)));
      const dialog = screen.getByRole('dialog', { name: 'Dodaj nowy element' });
      await user.type(within(dialog).getByRole('textbox'), 'lubimyczytac.pl/ksiazka/50{Enter}');

      expect(within(dialog).getByRole('alert')).toHaveTextContent('Podaj pełny link');
      expect(within(dialog).getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
      expect(requestsTo('POST', '/book/createBookUrl')).toHaveLength(0);

      await user.type(within(dialog).getByRole('textbox'), 'x');
      expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
    });

    it('adds an item from a URL to the chosen list and the all-items list', async () => {
      await loginAndLoad();
      server.use(http.post(`${API}/book/createBookUrl`, () => HttpResponse.json(book(50))));

      await user.click(screen.getAllByRole('button', { name: 'Dodaj' }).find((b) => !sidebar().contains(b)));
      const dialog = screen.getByRole('dialog');
      await user.type(within(dialog).getByRole('textbox'), 'https://lubimyczytac.pl/ksiazka/50/book-50');
      await user.selectOptions(within(dialog).getAllByRole('combobox')[0], 'b-fav');
      await user.click(within(dialog).getByRole('button', { name: 'Dodaj' }));

      expect(await within(sidebar()).findByRole('button', { name: 'Ulubione (3)' })).toBeInTheDocument();
      expect(within(sidebar()).getByRole('button', { name: 'Wszystkie książki (36)' })).toBeInTheDocument();
      expect(requestsTo('POST', '/book/createBookUrl')[0].params).toEqual({
        url: 'https://lubimyczytac.pl/ksiazka/50/book-50',
        listId: 'b-fav',
      });
    });

    it('keeps the chosen platform of a new game although the server response leaves it out', async () => {
      await loginAndLoad();
      // Like the real backend: the platform is saved, but the response is built before that.
      server.use(http.post(`${API}/game/createGameUrl`, () => HttpResponse.json(game(50, { userGamePlatform: null }))));

      await user.click(screen.getByText('Gry'));
      await user.click(screen.getAllByRole('button', { name: 'Dodaj' }).find((b) => !sidebar().contains(b)));
      const dialog = screen.getByRole('dialog');
      await user.type(within(dialog).getByRole('textbox'), 'https://www.gry-online.pl/gry/game-50');
      await user.selectOptions(within(dialog).getAllByRole('combobox')[1], 'PS5');
      await user.click(within(dialog).getByRole('button', { name: 'Dodaj' }));

      expect(await within(sidebar()).findByRole('button', { name: 'Wszystkie gry (3)' })).toBeInTheDocument();
      expect(requestsTo('POST', '/game/createGameUrl')[0].params).toMatchObject({ gamePlatform: 'PS5' });
      await openDetails('Game 50');
      expect(await screen.findByDisplayValue('PS5')).toBeInTheDocument();
      await vi.waitFor(() => {
        const allGames = syncedLists().find((list) => list.id === 'g-all');
        expect(allGames.gameWithUserDetailsDtos.at(-1).userGamePlatform).toBe('PS5');
      });
    });

    it('shows titles that contain a stray percent sign', async () => {
      const lists = buildLists();
      lists[0].bookWithUserDetailsDtos[0].title = '100% Wolf';
      await loginAndLoad(lists);

      expect(shownTitles()[0]).toBe('100% Wolf');
    });

    it('drops the local cache when the server does not accept a sync', async () => {
      await loginAndLoad();
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      server.use(
        http.post(`${API}/book/list`, () =>
          HttpResponse.json({ id: 'b-new', name: 'Nowa', listType: 'BOOK_LIST', bookWithUserDetailsDtos: [] }),
        ),
        http.post(`${API}/user/sync`, () => new HttpResponse(null, { status: 500 })),
      );

      await user.click(within(sidebar()).getByRole('button', { name: 'Dodaj' }));
      await user.type(within(screen.getByRole('dialog')).getByRole('textbox'), 'Nowa{Enter}');

      await vi.waitFor(() => expect(localStorage.getItem('allUserLists')).toBeNull());
    });

    it('returns to the login form when the session expires', async () => {
      await loginAndLoad();
      cognito.dropSession();

      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');

      expect(await screen.findByRole('heading', { name: 'Logowanie' })).toBeInTheDocument();
      expect(screen.getByText('Sesja wygasła, zaloguj się ponownie')).toBeInTheDocument();
      expect(requestsTo('GET', '/book/list')).toHaveLength(0);
    });

    it('does not show or send the lists of an expired session to another user', async () => {
      await loginAndLoad();
      cognito.dropSession();
      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');
      await screen.findByRole('heading', { name: 'Logowanie' });

      cognito.nextUser = 'Ola';
      let releaseResponse;
      server.use(http.post(`${API}/user/lists`, async () => {
        await new Promise((resolve) => { releaseResponse = resolve; });
        return HttpResponse.json({ allLists: buildLists().slice(0, 1) });
      }));
      await user.type(screen.getByLabelText('Adres email'), 'ola@example.com');
      await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
      await user.click(screen.getByRole('button', { name: 'Zaloguj' }));

      await vi.waitFor(() => expect(releaseResponse).toBeDefined());
      // While Ola waits for the server, nothing of Ala's is on screen or in the request.
      expect(screen.queryByRole('button', { name: 'Wszystkie książki (35)' })).not.toBeInTheDocument();
      expect(screen.queryByText('Book 1')).not.toBeInTheDocument();
      const lastSync = requestsTo('POST', '/user/lists').at(-1).body;
      expect(lastSync.syncInfo.syncTimestamp).toBeNull();
      expect(lastSync.currentLists).toEqual({ bookLists: [], movieLists: [], gameLists: [] });
      releaseResponse();
      expect(await screen.findByText('Ola')).toBeInTheDocument();
      expect(localStorage.getItem('allUserListsOwner')).toBe('sub-Ola');
    });

    it('shows the cached lists at once and sends them when the same user comes back', async () => {
      await loginAndLoad();
      cognito.dropSession();
      await user.selectOptions(screen.getByDisplayValue('Utworzono'), 'title');
      await screen.findByRole('heading', { name: 'Logowanie' });

      await user.type(screen.getByLabelText('Adres email'), 'ala@example.com');
      await user.type(screen.getByLabelText('Hasło'), 'Secret1!');
      await user.click(screen.getByRole('button', { name: 'Zaloguj' }));

      await screen.findByRole('button', { name: 'Wszystkie książki (35)' });
      const lastSync = requestsTo('POST', '/user/lists').at(-1).body;
      expect(lastSync.syncInfo.syncTimestamp).not.toBeNull();
      expect(lastSync.currentLists.bookLists.length).toBeGreaterThan(0);
    });

    describe('item details', () => {
      it('opens and closes the details of an item', async () => {
        await loginAndLoad();

        await openDetails('Book 1');
        expect(screen.getByRole('link', { name: 'Book 1' })).toHaveAttribute('href', book(1).lubimyCzytacUrl);
        expect(screen.getByText('Author 1')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Book 1' }));
        expect(screen.queryByRole('link', { name: 'Book 1' })).not.toBeInTheDocument();
      });

      it('starts the toolbar afresh for another item', async () => {
        await loginAndLoad();

        await openDetails('Book 1');
        await user.click(screen.getByRole('button', { name: 'Ukończ' }));
        expect(screen.getByLabelText('Data ukończenia')).toBeInTheDocument();

        await openDetails('Book 2');
        expect(screen.getByRole('link', { name: 'Book 2' })).toBeInTheDocument();
        expect(screen.queryByLabelText('Data ukończenia')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ukończ' })).toBeInTheDocument();
      });

      it('shows the lists that contain the item and follows changes to them', async () => {
        await loginAndLoad();
        server.use(http.post(`${API}/book/list/add`, () => HttpResponse.json({})));

        await openDetails('Book 1');
        const toolbar = document.querySelector('.item-toolbar');
        expect(within(toolbar).getByText('Wszystkie książki')).toBeInTheDocument();
        expect(within(toolbar).queryByText('Ulubione')).not.toBeInTheDocument();

        await user.click(within(toolbar).getByText('Wszystkie książki'));
        await user.click(await screen.findByText('Ulubione', { selector: '[class*="option"]' }));

        expect(await within(toolbar).findByText('Ulubione')).toBeInTheDocument();
        expect(within(sidebar()).getByRole('button', { name: 'Ulubione (3)' })).toBeInTheDocument();
      });

      it('marks an item as finished today', async () => {
        const { container } = await loginAndLoad();
        server.use(http.post(`${API}/book/finish`, () => HttpResponse.json({})));

        await openDetails('Book 1');
        await user.click(screen.getByRole('button', { name: 'Ukończ' }));
        await user.click(container.querySelector('.finish-icon'));

        await vi.waitFor(() => expect(requestsTo('POST', '/book/finish')).toHaveLength(1));
        expect(requestsTo('POST', '/book/finish')[0].params).toEqual({
          id: book(1).id,
          finishDate: todayIsoDateForTest(),
        });
        await vi.waitFor(() => expect(syncedLists()[0].bookWithUserDetailsDtos[0].readOn).toBe(todayIsoDateForTest()));
        expect(syncedLists()[0].bookWithUserDetailsDtos[0]).toEqual({ ...book(1), readOn: todayIsoDateForTest() });
        expect(screen.getByRole('button', { name: new RegExp(todayIsoDateForTest().split('-').reverse().join('.')) })).toBeInTheDocument();
      });

      it('does not mark an item as finished when the server fails', async () => {
        const { container } = await loginAndLoad();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        server.use(http.post(`${API}/book/finish`, () => new HttpResponse(null, { status: 500 })));

        await openDetails('Book 1');
        await user.click(screen.getByRole('button', { name: 'Ukończ' }));
        await user.click(container.querySelector('.finish-icon'));

        expect(await screen.findByText('Nie udało się zapisać daty ukończenia')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ukończ' })).toBeInTheDocument();
      });

      it('changes the book format and stores it in the local cache', async () => {
        await loginAndLoad();
        server.use(http.post(`${API}/book/format`, () => HttpResponse.json({})));

        await openDetails('Book 1');
        await user.selectOptions(screen.getByDisplayValue('Format...'), 'Digital');

        await vi.waitFor(() => expect(requestsTo('POST', '/book/format')).toHaveLength(1));
        expect(requestsTo('POST', '/book/format')[0].params).toEqual({ bookId: book(1).id, bookFormat: 'Digital' });
        await vi.waitFor(() => expect(syncedLists()[0].bookWithUserDetailsDtos[0].bookFormat).toBe('Digital'));
      });
    });
  });

  describe('titles switch default', () => {
    async function titlesSwitch() {
      mockDefaultApi(buildLists());
      cognito.storeSession('Ala');
      render(<App />, { wrapper: TaskStatusProvider });
      return screen.findByRole('switch', { name: 'Tytuły' });
    }

    it('shows titles when nothing is saved', async () => {
      expect(await titlesSwitch()).toBeChecked();
    });

    it('keeps titles off when the user turned them off', async () => {
      localStorage.setItem('savedShowTitle', 'false');
      expect(await titlesSwitch()).not.toBeChecked();
    });
  });

  describe('phone list panel', () => {
    afterEach(() => vi.restoreAllMocks());

    it('shows the tab name and closes with its close button', async () => {
      // A phone: narrower than every min-width, within every max-width.
      vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
        matches: query.includes('max-width'),
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      mockDefaultApi(buildLists());
      cognito.storeSession('Ala');
      render(<App />, { wrapper: TaskStatusProvider });

      await user.click(await screen.findByRole('button', { name: 'Moje listy' }));
      const panel = await screen.findByRole('dialog', { name: 'Moje listy' });
      expect(within(panel).getByText('Książki')).toBeInTheDocument();

      await user.click(within(panel).getByRole('button', { name: 'Zamknij listy' }));
      expect(screen.queryByRole('dialog', { name: 'Moje listy' })).not.toBeInTheDocument();
    });
  });
});
