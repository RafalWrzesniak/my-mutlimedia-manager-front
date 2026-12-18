import { http as client, onSessionExpired, SessionExpiredError, setTokenProvider } from './httpClient';
import { server, http, HttpResponse, API, requests } from '../../test/server';

describe('httpClient', () => {
  let expired;
  let unsubscribe;
  let authorization;

  beforeEach(() => {
    expired = vi.fn();
    unsubscribe = onSessionExpired(expired);
    server.use(
      http.get(`${API}/ping`, ({ request }) => {
        authorization = request.headers.get('Authorization');
        return HttpResponse.json({ pong: true });
      }),
    );
  });

  afterEach(() => unsubscribe());

  it('sends no token before sign-in', async () => {
    await client.get('/ping');
    expect(authorization).toBeNull();
  });

  it('asks the token provider for the token on every request', async () => {
    const tokens = ['first', 'second'];
    setTokenProvider(async () => tokens.shift());

    await client.get('/ping');
    expect(authorization).toBe('first');
    await client.get('/ping');
    expect(authorization).toBe('second');
    expect(expired).not.toHaveBeenCalled();
  });

  it('ends the session without sending a request when there is no token any more', async () => {
    setTokenProvider(async () => undefined);

    await expect(client.get('/ping')).rejects.toBeInstanceOf(SessionExpiredError);

    expect(expired).toHaveBeenCalledTimes(1);
    expect(requests).toHaveLength(0);
  });

  it('ends the session when the server answers 401', async () => {
    setTokenProvider(async () => 'jwt');
    server.use(http.get(`${API}/ping`, () => new HttpResponse(null, { status: 401 })));

    await expect(client.get('/ping')).rejects.toBeInstanceOf(SessionExpiredError);
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('passes other errors through', async () => {
    server.use(http.get(`${API}/ping`, () => new HttpResponse(null, { status: 500 })));

    await expect(client.get('/ping')).rejects.toMatchObject({ response: { status: 500 } });
    expect(expired).not.toHaveBeenCalled();
  });
});
