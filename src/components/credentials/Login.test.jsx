import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from './Login';
import { useAuth } from '../../auth/useAuth';
import { server, http, HttpResponse, API, requestsTo } from '../../test/server';
import { cognito, cognitoError } from '../../test/cognitoMock';
import { TaskStatusProvider, useTaskStatus } from '../../state/TaskStatusContext';

vi.mock('amazon-cognito-identity-js', () => import('../../test/cognitoMock'));

// The form together with the hook that talks to Cognito and the status message, as App wires them.
function LoginWithAuth({ onLoggedIn = vi.fn() }) {
  const { isRestoring, isLoggedIn, username, logIn, register } = useAuth({ onLoggedIn });
  const { task } = useTaskStatus();
  if (isRestoring) return null;
  return (
    <>
      <p role="status">{task}</p>
      {isLoggedIn ? <p>Zalogowano: {username}</p> : <Login onLogIn={logIn} onRegister={register} />}
    </>
  );
}

beforeEach(() => {
  cognito.reset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('Login', () => {
  it('logs in', async () => {
    const onSuccessfulLogin = vi.fn();
    render(<LoginWithAuth onLoggedIn={onSuccessfulLogin} />, { wrapper: TaskStatusProvider });

    await userEvent.type(await screen.findByLabelText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByLabelText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    expect(cognito.signIn).toHaveBeenCalledWith({ username: 'ala@example.com', password: 'Secret1!' });
    await vi.waitFor(() => expect(onSuccessfulLogin).toHaveBeenCalledWith({ id: 'sub-Ala', name: 'Ala' }));
    expect(screen.getByText('Zalogowano: Ala')).toBeInTheDocument();
  });

  it('shows a translated error and keeps the email', async () => {
    cognito.signIn.mockRejectedValue(cognitoError('NotAuthorizedException', 'Incorrect username or password.'));
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });

    await userEvent.type(await screen.findByLabelText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByLabelText('Hasło'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    expect(await screen.findByText('Niepoprawny login lub hasło dla użytkownika: ala@example.com')).toBeInTheDocument();
    expect(screen.getByLabelText('Adres email')).toHaveValue('ala@example.com');
    expect(screen.getByLabelText('Hasło')).toHaveValue('');
  });

  it('shows the Cognito error of a failed registration', async () => {
    cognito.signUp.mockRejectedValue(cognitoError('UsernameExistsException', 'An account with the given email already exists.'));
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });

    await fillRegistration({ username: 'Alicja' });

    expect(await screen.findByText('Ten adres email jest już zajęty')).toBeInTheDocument();
    expect(screen.getByLabelText('Adres email')).toHaveValue('');
  });

  async function fillRegistration({
    username = 'Ala',
    email = 'ala@example.com',
    password = 'Secret1!',
    repeated = 'Secret1!',
  }) {
    await userEvent.click(await screen.findByText('Zarejestruj'));
    await userEvent.type(screen.getByLabelText('Nazwa użytkownika'), username);
    await userEvent.type(screen.getByLabelText('Adres email'), email);
    await userEvent.type(screen.getByLabelText('Hasło'), password);
    await userEvent.type(screen.getByLabelText('Powtórz hasło'), repeated);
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
    cognito.nextUser = 'Alicja';
    server.use(http.post(`${API}/user/register`, () => HttpResponse.json({})));
    const onSuccessfulLogin = vi.fn();
    render(<LoginWithAuth onLoggedIn={onSuccessfulLogin} />, { wrapper: TaskStatusProvider });

    await fillRegistration({ username: 'Alicja' });
    expect(screen.getByText(/Konto utworzone/)).toBeInTheDocument();
    expect(cognito.signUp).toHaveBeenCalledWith({
      username: 'ala@example.com',
      password: 'Secret1!',
      options: { userAttributes: { email: 'ala@example.com', preferred_username: 'Alicja' } },
    });

    await userEvent.type(screen.getByLabelText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByLabelText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    await vi.waitFor(() => expect(onSuccessfulLogin).toHaveBeenCalledWith({ id: 'sub-Alicja', name: 'Alicja' }));
    // The backend takes the identity from the ID token: nothing about the user is sent or kept on the device.
    expect(requestsTo('POST', '/user/register')[0].params).toEqual({});
    expect(localStorage.getItem('registrationPending')).toBeNull();
    expect(localStorage.getItem('registrationDataEmail')).toBeNull();
  });

  it('does not continue when the app registration fails and retries on the next login', async () => {
    cognito.nextUser = 'Alicja';
    server.use(http.post(`${API}/user/register`, () => new HttpResponse(null, { status: 500 })));
    const onSuccessfulLogin = vi.fn();
    render(<LoginWithAuth onLoggedIn={onSuccessfulLogin} />, { wrapper: TaskStatusProvider });

    await fillRegistration({ username: 'Alicja' });
    await userEvent.type(screen.getByLabelText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByLabelText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Nie udało się zainicjalizować konta. Spróbuj zalogować się ponownie.',
    );
    expect(onSuccessfulLogin).not.toHaveBeenCalled();
    expect(cognito.signOut).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Logowanie' })).toBeInTheDocument();
    expect(localStorage.getItem('registrationPending')).toBe('true');
  });

  it('finishes a registration started by an older version and removes its stored data', async () => {
    localStorage.setItem('registrationDataUserId', 'sub-1');
    localStorage.setItem('registrationDataUsername', 'Alicja');
    localStorage.setItem('registrationDataEmail', 'ala@example.com');
    cognito.nextUser = 'Alicja';
    server.use(http.post(`${API}/user/register`, () => HttpResponse.json({})));
    const onSuccessfulLogin = vi.fn();
    render(<LoginWithAuth onLoggedIn={onSuccessfulLogin} />, { wrapper: TaskStatusProvider });

    await userEvent.type(await screen.findByLabelText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByLabelText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    await vi.waitFor(() => expect(onSuccessfulLogin).toHaveBeenCalledWith({ id: 'sub-Alicja', name: 'Alicja' }));
    expect(requestsTo('POST', '/user/register')).toHaveLength(1);
    expect(localStorage.getItem('registrationDataUserId')).toBeNull();
    expect(localStorage.getItem('registrationDataUsername')).toBeNull();
    expect(localStorage.getItem('registrationDataEmail')).toBeNull();
  });

  it('shows and hides the password', async () => {
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });
    const password = await screen.findByLabelText('Hasło');
    expect(password).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Pokaż hasło' }));
    expect(password).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Ukryj hasło' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('tells which field the different passwords are about', async () => {
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });
    await fillRegistration({ repeated: 'Other1!' });
    expect(screen.getByLabelText('Powtórz hasło')).toHaveAccessibleDescription('Hasła muszą być takie same!');
  });

  it('blocks the button while logging in', async () => {
    let finish;
    cognito.signIn.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    render(<LoginWithAuth />, { wrapper: TaskStatusProvider });

    await userEvent.type(await screen.findByLabelText('Adres email'), 'ala@example.com');
    await userEvent.type(screen.getByLabelText('Hasło'), 'Secret1!');
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj' }));

    const button = screen.getByRole('button', { name: 'Zaloguj' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(cognito.signIn).toHaveBeenCalledTimes(1);
    finish({ isSignedIn: false, nextStep: { signInStep: 'DONE' } });
  });
});
