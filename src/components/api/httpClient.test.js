import { http as client, onSessionExpired, SessionExpiredError } from './httpClient';
import { server, http, HttpResponse, API, requests } from '../../test/server';

function jwt(payload) {
  const encode = (value) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  return `${encode({ alg: 'none' })}.${encode(payload)}.signature`;
}

const nowInSeconds = () => Math.floor(Date.now() / 1000);

describe('httpClient', () => {
  let expired;
  let unsubscribe;

  beforeEach(() => {
    expired = vi.fn();
    unsubscribe = onSessionExpired(expired);
    server.use(http.get(`${API}/ping`, () => HttpResponse.json({ pong: true })));
  });

  afterEach(() => unsubscribe());

  it('sends a valid token', async () => {
    const token = jwt({ exp: nowInSeconds() + 3600 });
    localStorage.setItem('authorizationBearer', token);

    await client.get('/ping');

    expect(expired).not.toHaveBeenCalled();
    expect(requests).toHaveLength(1);
  });

  it('ends the session without sending a request when the token has expired', async () => {
    localStorage.setItem('authorizationBearer', jwt({ exp: nowInSeconds() - 1 }));

    await expect(client.get('/ping')).rejects.toBeInstanceOf(SessionExpiredError);

    expect(expired).toHaveBeenCalledTimes(1);
    expect(requests).toHaveLength(0);
    expect(localStorage.getItem('authorizationBearer')).toBeNull();
  });

  it('ends the session when the server answers 401', async () => {
    localStorage.setItem('authorizationBearer', 'not-a-jwt');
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
