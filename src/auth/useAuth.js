import { useEffect, useEffectEvent, useState } from 'react';
import { onSessionExpired, setTokenProvider } from '../components/api/httpClient';
import { registerInApp } from '../components/api/MultimediaManagerApi';
import { currentUser, endSession, idToken, signIn, signUp } from './cognito';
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

const LEGACY_TOKEN_KEY = 'authorizationBearer';

export function useAuth({ onLoggedIn, onSessionExpired: onExpired }) {
  const taskService = useTaskActions();
  const [user, setUser] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);

  const startSession = async (signedInUser) => {
    setTokenProvider(idToken);

    const registration = pendingRegistration();
    if (registration) {
      taskService.setTask('Inicjalizuje konto...', true);
      try {
        await registerInApp(registration.userId, registration.username, registration.email);
      } catch (error) {
        setTokenProvider(undefined);
        await endSession().catch(() => {});
        taskService.setError(error, 'Nie udało się zainicjalizować konta. Spróbuj zalogować się ponownie.');
        return;
      }
      clearPendingRegistration();
      taskService.clearTask();
    }

    setUser(signedInUser);
    onLoggedIn?.(signedInUser.name);
  };

  const handleExpired = useEffectEvent(() => {
    setUser(null);
    endSession().catch(() => {});
    onExpired?.();
  });

  const restoreSession = useEffectEvent((signedInUser) => startSession(signedInUser));

  useEffect(() => onSessionExpired(handleExpired), []);
  useEffect(() => {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    currentUser()
      .then((signedInUser) => signedInUser && restoreSession(signedInUser))
      .catch((error) => console.error('Nie udało się odtworzyć sesji:', error))
      .finally(() => setIsRestoring(false));
  }, []);

  const logIn = async (email, password) => {
    await startSession(await signIn(email, password));
  };

  const register = async (username, email, password) => {
    const { userId } = await signUp(username, email, password);
    savePendingRegistration({ userId, username, email });
  };

  return {
    isRestoring,
    isLoggedIn: user !== null,
    username: user?.name ?? '',
    logIn,
    register,
  };
}
