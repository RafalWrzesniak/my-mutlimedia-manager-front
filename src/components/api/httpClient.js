import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export class SessionExpiredError extends Error {
  constructor() {
    super('Session expired');
    this.name = 'SessionExpiredError';
  }
}

let sessionExpiredHandler = () => {};

// App registers what to do when the session ends (show the login form). Returns an unsubscribe function.
export function onSessionExpired(handler) {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) {
      sessionExpiredHandler = () => {};
    }
  };
}

let tokenProvider;

export function setTokenProvider(provider) {
  tokenProvider = provider;
}

function expireSession() {
  tokenProvider = undefined;
  sessionExpiredHandler();
}

function serializeParams(params) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null) {
      query.append(name, value);
    }
  }
  return query.toString();
}

export const http = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  paramsSerializer: { serialize: serializeParams },
});

http.interceptors.request.use(async (config) => {
  if (tokenProvider) {
    const token = await tokenProvider();
    if (!token) {
      expireSession();
      throw new SessionExpiredError();
    }
    config.headers.Authorization = token;
  }
  return config;
});

export const retryConfig = { delayMs: 3000 };
const RETRYABLE_STATUSES = [502, 503, 504];

function shouldRetry(error) {
  const { config } = error;
  if (!config || config.retried || error.code === 'ERR_CANCELED') return false;
  if (config.method !== 'get' && !config.retryable) return false;
  return !error.response || RETRYABLE_STATUSES.includes(error.response.status);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      expireSession();
      return Promise.reject(new SessionExpiredError());
    }
    if (shouldRetry(error)) {
      await wait(retryConfig.delayMs);
      return http.request({ ...error.config, retried: true });
    }
    return Promise.reject(error);
  },
);

// Text for a 429, which API Gateway returns when its request limit (throttling) is exceeded.
export function tooManyRequestsMessage(error) {
  if (error?.response?.status !== 429) return undefined;
  return 'Serwer jest teraz przeciążony. Spróbuj ponownie za chwilę.';
}
