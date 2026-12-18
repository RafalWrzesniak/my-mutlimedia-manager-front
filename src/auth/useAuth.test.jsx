import { act, renderHook } from '@testing-library/react';
import { useAuth } from './useAuth';
import { cognito, session } from '../test/cognitoMock';
import { http as httpClient } from '../components/api/httpClient';
import { server, http, HttpResponse, API } from '../test/server';

vi.mock('amazon-cognito-identity-js', () => import('../test/cognitoMock'));

const taskService = { setTask: vi.fn(), setError: vi.fn(), clearTask: vi.fn() };

beforeEach(() => {
  cognito.authenticate.mockReset();
  cognito.authenticate.mockImplementation((_, callbacks) => callbacks.onSuccess(session('Ala')));
});

function renderAuth(options = {}) {
  return renderHook(() => useAuth({ taskService, ...options }));
}

describe('useAuth', () => {
  it('starts signed out', () => {
    const { result } = renderAuth();
    expect(result.current.isLoggedIn).toBe(false);
    expect(result.current.username).toBe('');
  });

  it('signs in, stores the token and reports the user', async () => {
    const onLoggedIn = vi.fn();
    const { result } = renderAuth({ onLoggedIn });

    await act(() => result.current.logIn('ala@example.com', 'Secret1!'));

    expect(result.current.isLoggedIn).toBe(true);
    expect(result.current.username).toBe('Ala');
    expect(localStorage.getItem('authorizationBearer')).toBe('jwt');
    expect(onLoggedIn).toHaveBeenCalledWith('Ala');
  });

  it('rejects with the Cognito error and stays signed out', async () => {
    cognito.authenticate.mockImplementation((_, callbacks) =>
      callbacks.onFailure(new Error('Incorrect username or password.')),
    );
    const { result } = renderAuth();

    await act(() => expect(result.current.logIn('ala@example.com', 'x')).rejects.toThrow('Incorrect username'));

    expect(result.current.isLoggedIn).toBe(false);
  });

  it('signs out and reports it when the server rejects the session', async () => {
    const onSessionExpired = vi.fn();
    server.use(http.get(`${API}/expired`, () => new HttpResponse(null, { status: 401 })));
    const { result } = renderAuth({ onSessionExpired });
    await act(() => result.current.logIn('ala@example.com', 'Secret1!'));

    await act(() => httpClient.get('/expired').catch(() => {}));

    expect(result.current.isLoggedIn).toBe(false);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('authorizationBearer')).toBeNull();
  });
});
