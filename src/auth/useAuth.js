import { useEffect, useEffectEvent, useState } from 'react';
import { onSessionExpired, setToken } from '../components/api/httpClient';
import { registerInApp } from '../components/api/MultimediaManagerApi';
import { authenticate, signUp } from './cognito';
import { useTaskActions } from '../state/TaskStatusContext';

const PENDING_REGISTRATION = {
  userId: 'registrationDataUserId',
  username: 'registrationDataUsername',
  email: 'registrationDataEmail',
};

function pendingRegistration() {
  const userId = localStorage.getItem(PENDING_REGISTRATION.userId);
  const username = localStorage.getItem(PENDING_REGISTRATION.username);
  const email = localStorage.getItem(PENDING_REGISTRATION.email);
  return userId && username && email ? { userId, username, email } : undefined;
}

function savePendingRegistration({ userId, username, email }) {
  localStorage.setItem(PENDING_REGISTRATION.userId, userId);
  localStorage.setItem(PENDING_REGISTRATION.username, username);
  localStorage.setItem(PENDING_REGISTRATION.email, email);
}

function clearPendingRegistration() {
  Object.values(PENDING_REGISTRATION).forEach((key) => localStorage.removeItem(key));
}

export function useAuth({ onLoggedIn, onSessionExpired: onExpired }) {
  const taskService = useTaskActions();
  const [user, setUser] = useState(null);

  const handleExpired = useEffectEvent(() => {
    setUser(null);
    onExpired?.();
  });

  useEffect(() => onSessionExpired(handleExpired), []);

  const logIn = async (email, password) => {
    const session = await authenticate(email, password);
    setToken(session.idToken.jwtToken);

    const registration = pendingRegistration();
    if (registration) {
      taskService.setTask('Inicjalizuje konto...', true);
      try {
        await registerInApp(registration.userId, registration.username, registration.email);
      } catch (error) {
        taskService.setError(error, 'Nie udało się zainicjalizować konta. Spróbuj zalogować się ponownie.');
        return;
      }
      clearPendingRegistration();
      taskService.clearTask();
    }

    const name = session.idToken.payload.preferred_username;
    setUser({ name });
    onLoggedIn?.(name);
  };

  const register = async (username, email, password) => {
    const result = await signUp(username, email, password);
    savePendingRegistration({ userId: result.userSub, username, email });
  };

  return {
    isLoggedIn: user !== null,
    username: user?.name ?? '',
    logIn,
    register,
  };
}
