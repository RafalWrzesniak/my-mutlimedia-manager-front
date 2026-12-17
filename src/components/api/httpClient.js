import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const TOKEN_KEY = 'authorizationBearer';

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

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Reads the `exp` claim of a JWT. Returns undefined when the token cannot be read.
function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}

function expireSession() {
  clearToken();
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

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    // An expired token would only get a 401 back, so skip the round trip and end the session right away.
    const expiresAt = tokenExpiry(token);
    if (expiresAt !== undefined && expiresAt <= Date.now()) {
      expireSession();
      throw new SessionExpiredError();
    }
    config.headers.Authorization = token;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      expireSession();
      return Promise.reject(new SessionExpiredError());
    }
    return Promise.reject(error);
  },
);
