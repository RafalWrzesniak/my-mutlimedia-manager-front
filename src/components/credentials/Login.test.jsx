import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from './Login';
import { useAuth } from '../../auth/useAuth';
import { server, http, HttpResponse, API, requestsTo } from '../../test/server';
import { cognito, session } from '../../test/cognitoMock';
import { TaskStatusProvider, useTaskStatus } from '../../state/TaskStatusContext';

vi.mock('amazon-cognito-identity-js', () => import('../../test/cognitoMock'));

// The form together with the hook that talks to Cognito and the status message, as App wires them.
function LoginWithAuth({ onLoggedIn = vi.fn() }) {
  const { isLoggedIn, username, logIn, register } = useAuth({ onLoggedIn });
  const { task } = useTaskStatus();
  return (
    <>
      <p role="status">{task}</p>
      {isLoggedIn ? <p>Zalogowano: {username}</p> : <Login onLogIn={logIn} onRegister={register} />}
    </>
  );
}

beforeEach(() => {
  cognito.authenticate.mockReset();
  cognito.signUp.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('Login', () => {
  it('logs in and stores the token', async () => {
    cognito.authenticate.mockImplementation((_, cb) => cb.onSuccess(session('Ala')));
    const onSuccessfulLogin = vi.fn();
    render(<LoginWithAuth onLoggedIn={onSuccessfulLogin} />, { wrapper: TaskStatusProvider });

    await userEvent.type(screen.getByPlaceholderText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByPlaceholderText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    expect(cognito.authenticate).toHaveBeenCalledWith(
      { Username: 'ala@example.com', Password: 'Secret1!' },
      expect.anything(),
    );
    await vi.waitFor(() => expect(onSuccessfulLogin).toHaveBeenCalledWith('Ala'));
    expect(localStorage.getItem('authorizationBearer')).toBe('jwt');
    expect(screen.getByText('Zalogowano: Ala')).toBeInTheDocument();
  });

  it.each([
    ['Incorrect username or password.', 'Niepoprawny login lub hasło dla użytkownika: ala@example.com'],
    ['User does not exist.', 'Nie znaleziono użytkownika z mailem: ala@example.com'],
  ])('translates the Cognito error "%s"', async (cognitoMessage, shown) => {
    cognito.authenticate.mockImplementation((_, cb) => cb.onFailure(new Error(cognitoMessage)));
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });

    await userEvent.type(screen.getByPlaceholderText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByPlaceholderText('Hasło'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    expect(await screen.findByText(shown)).toBeInTheDocument();
  });

  async function fillRegistration({
    username = 'Ala',
    email = 'ala@example.com',
    password = 'Secret1!',
    repeated = 'Secret1!',
  }) {
    await userEvent.click(screen.getByText('Zarejestruj'));
    await userEvent.type(screen.getByPlaceholderText('Nazwa użytkownika'), username);
    await userEvent.type(screen.getByPlaceholderText('E-mail'), email);
    await userEvent.type(screen.getByPlaceholderText('Hasło'), password);
    await userEvent.type(screen.getByPlaceholderText('Powtórz hasło'), repeated);
    await userEvent.click(screen.getByRole('button', { name: 'Zarejestruj' }));
  }

  it('rejects registration with different passwords', async () => {
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });
    await fillRegistration({ repeated: 'Other1!' });
    expect(screen.getByText('Hasła muszą być takie same!')).toBeInTheDocument();
    expect(cognito.signUp).not.toHaveBeenCalled();
  });

  it('rejects a too short username', async () => {
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });
    await fillRegistration({ username: 'Al' });
    expect(screen.getByText(/Nazwa użytkownika musi mieć między 4-32 znaki/)).toBeInTheDocument();
  });

  it('registers and finishes app registration on the first login', async () => {
    cognito.signUp.mockImplementation((email, password, attrs, validation, cb) => cb(null, { userSub: 'sub-1' }));
    cognito.authenticate.mockImplementation((_, cb) => cb.onSuccess(session('Alicja')));
    server.use(http.post(`${API}/user/register`, () => HttpResponse.json({})));
    const onSuccessfulLogin = vi.fn();
    render(<LoginWithAuth onLoggedIn={onSuccessfulLogin} />, { wrapper: TaskStatusProvider });

    await fillRegistration({ username: 'Alicja' });
    expect(screen.getByText(/Konto utworzone/)).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByPlaceholderText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    await vi.waitFor(() => expect(onSuccessfulLogin).toHaveBeenCalledWith('Alicja'));
    expect(requestsTo('POST', '/user/register')[0].params).toEqual({
      username: 'sub-1',
      preferredUsername: 'Alicja',
      email: 'ala@example.com',
    });
    expect(localStorage.getItem('registrationDataUserId')).toBeNull();
  });

  it('does not continue when the app registration fails and retries on the next login', async () => {
    cognito.signUp.mockImplementation((email, password, attrs, validation, cb) => cb(null, { userSub: 'sub-1' }));
    cognito.authenticate.mockImplementation((_, cb) => cb.onSuccess(session('Alicja')));
    server.use(http.post(`${API}/user/register`, () => new HttpResponse(null, { status: 500 })));
    const onSuccessfulLogin = vi.fn();
    render(<LoginWithAuth onLoggedIn={onSuccessfulLogin} />, { wrapper: TaskStatusProvider });

    await fillRegistration({ username: 'Alicja' });
    await userEvent.type(screen.getByPlaceholderText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByPlaceholderText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Nie udało się zainicjalizować konta. Spróbuj zalogować się ponownie.',
    );
    expect(onSuccessfulLogin).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Logowanie' })).toBeInTheDocument();
    expect(localStorage.getItem('registrationDataUserId')).toBe('sub-1');
  });
});
