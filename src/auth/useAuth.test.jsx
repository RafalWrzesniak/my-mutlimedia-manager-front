import { act, renderHook, waitFor } from '@testing-library/react';
import { useAuth } from './useAuth';
import { cognito, cognitoError } from '../test/cognitoMock';
import { http as httpClient } from '../components/api/httpClient';
import { server, http, HttpResponse, API, requests } from '../test/server';
import { TaskStatusProvider } from '../state/TaskStatusContext';

vi.mock('amazon-cognito-identity-js', () => import('../test/cognitoMock'));

beforeEach(() => {
  cognito.reset();
  server.use(http.get(`${API}/ping`, () => HttpResponse.json({})));
});

async function renderAuth(options = {}) {
  const view = renderHook(() => useAuth(options), { wrapper: TaskStatusProvider });
  await waitFor(() => expect(view.result.current.isRestoring).toBe(false));
  return view;
}

describe('useAuth', () => {
  it('starts signed out when no session is stored', async () => {
    const { result } = await renderAuth();
    expect(result.current.isLoggedIn).toBe(false);
    expect(result.current.username).toBe('');
  });

  it('restores a stored session', async () => {
    cognito.storeSession('Ala');
    const onLoggedIn = vi.fn();

    const { result } = await renderAuth({ onLoggedIn });

    expect(result.current.isLoggedIn).toBe(true);
    expect(result.current.username).toBe('Ala');
    expect(onLoggedIn).toHaveBeenCalledWith({ id: 'sub-Ala', name: 'Ala' });
  });

  it('removes the token stored by the previous version', async () => {
    localStorage.setItem('authorizationBearer', 'old-jwt');
    await renderAuth();
    expect(localStorage.getItem('authorizationBearer')).toBeNull();
  });

  it('signs in and sends the current token with API requests', async () => {
    const onLoggedIn = vi.fn();
    const { result } = await renderAuth({ onLoggedIn });

    await act(() => result.current.logIn('ala@example.com', 'Secret1!'));
    expect(cognito.signIn).toHaveBeenCalledWith({ username: 'ala@example.com', password: 'Secret1!' });
    expect(result.current.isLoggedIn).toBe(true);
    expect(result.current.username).toBe('Ala');
    expect(onLoggedIn).toHaveBeenCalledWith({ id: 'sub-Ala', name: 'Ala' });

    let authorization;
    server.use(
      http.get(`${API}/ping`, ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({});
      }),
    );
    cognito.storeSession('Ala', 'refreshed-jwt');
    await httpClient.get('/ping');
    expect(authorization).toBe('refreshed-jwt');
  });

  it('rejects with the Cognito error and stays signed out', async () => {
    cognito.signIn.mockRejectedValue(cognitoError('NotAuthorizedException', 'Incorrect username or password.'));
    const { result } = await renderAuth();

    await act(() => expect(result.current.logIn('ala@example.com', 'x')).rejects.toThrow('Incorrect username'));

    expect(result.current.isLoggedIn).toBe(false);
  });

  it('rejects a sign-in that needs another step', async () => {
    cognito.signIn.mockResolvedValue({ isSignedIn: false, nextStep: { signInStep: 'CONFIRM_SIGN_UP' } });
    const { result } = await renderAuth();

    await act(() =>
      expect(result.current.logIn('ala@example.com', 'x')).rejects.toMatchObject({ step: 'CONFIRM_SIGN_UP' }),
    );
    expect(result.current.isLoggedIn).toBe(false);
  });

  it('ends the session when the library has no tokens any more', async () => {
    const onSessionExpired = vi.fn();
    const { result } = await renderAuth({ onSessionExpired });
    await act(() => result.current.logIn('ala@example.com', 'Secret1!'));
    cognito.dropSession();

    await act(() => httpClient.get('/ping').catch(() => {}));

    expect(result.current.isLoggedIn).toBe(false);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(requests).toHaveLength(0);
  });

  it('signs out of Cognito when the server rejects the session', async () => {
    const onSessionExpired = vi.fn();
    server.use(http.get(`${API}/expired`, () => new HttpResponse(null, { status: 401 })));
    const { result } = await renderAuth({ onSessionExpired });
    await act(() => result.current.logIn('ala@example.com', 'Secret1!'));

    await act(() => httpClient.get('/expired').catch(() => {}));

    expect(result.current.isLoggedIn).toBe(false);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(cognito.signOut).toHaveBeenCalledTimes(1);
  });
});
