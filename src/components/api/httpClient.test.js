import {
  http as client,
  onSessionExpired,
  SessionExpiredError,
  setTokenProvider,
  tooManyRequestsMessage,
} from './httpClient';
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
    expect(requests).toHaveLength(1);
  });

  describe('retry after a gateway timeout (cold Lambda)', () => {
    const timeoutOnce = (method, path) => {
      let calls = 0;
      return http[method](`${API}${path}`, () =>
        ++calls === 1 ? new HttpResponse(null, { status: 504 }) : HttpResponse.json({ ok: true }),
      );
    };

    it('repeats a read once', async () => {
      server.use(timeoutOnce('get', '/ping'));

      await expect(client.get('/ping')).resolves.toMatchObject({ data: { ok: true } });
      expect(requests).toHaveLength(2);
    });

    it('repeats a POST marked as retryable', async () => {
      server.use(timeoutOnce('post', '/user/lists'));

      await expect(client.post('/user/lists', {}, { retryable: true })).resolves.toMatchObject({ data: { ok: true } });
      expect(requests).toHaveLength(2);
    });

    it('does not repeat other POSTs, so nothing is created twice', async () => {
      server.use(timeoutOnce('post', '/book/createBookUrl'));

      await expect(client.post('/book/createBookUrl')).rejects.toMatchObject({ response: { status: 504 } });
      expect(requests).toHaveLength(1);
    });

    it('gives up after one retry', async () => {
      server.use(http.get(`${API}/ping`, () => new HttpResponse(null, { status: 504 })));

      await expect(client.get('/ping')).rejects.toMatchObject({ response: { status: 504 } });
      expect(requests).toHaveLength(2);
    });
  });

  describe('tooManyRequestsMessage', () => {
    it('explains API Gateway throttling', () => {
      const error = { response: { status: 429, data: { message: 'Too Many Requests' } } };
      expect(tooManyRequestsMessage(error)).toBe('Serwer jest teraz przeciążony. Spróbuj ponownie za chwilę.');
    });

    it('ignores other errors', () => {
      expect(tooManyRequestsMessage({ response: { status: 500 } })).toBeUndefined();
      expect(tooManyRequestsMessage(new Error('x'))).toBeUndefined();
    });
  });
});
