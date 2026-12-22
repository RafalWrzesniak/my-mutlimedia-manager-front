import { useEffect, useEffectEvent, useState } from 'react';
import { onSessionExpired, setTokenProvider } from '../components/api/httpClient';
import { registerInApp } from '../components/api/MultimediaManagerApi';
import { currentUser, endSession, idToken, signIn, signUp } from './cognito';
import { useTaskActions } from '../state/TaskStatusContext';

// Only a flag is kept: the backend reads who is registering from the ID token.
const PENDING_REGISTRATION_KEY = 'registrationPending';
// Written by older versions (they also stored the user's id, name and email); still honoured, then removed.
const LEGACY_REGISTRATION_KEYS = ['registrationDataUserId', 'registrationDataUsername', 'registrationDataEmail'];

function isRegistrationPending() {
  return (
    localStorage.getItem(PENDING_REGISTRATION_KEY) === 'true' ||
    localStorage.getItem(LEGACY_REGISTRATION_KEYS[0]) !== null
  );
}

function markRegistrationPending() {
  localStorage.setItem(PENDING_REGISTRATION_KEY, 'true');
}

function clearPendingRegistration() {
  [PENDING_REGISTRATION_KEY, ...LEGACY_REGISTRATION_KEYS].forEach((key) => localStorage.removeItem(key));
}

const LEGACY_TOKEN_KEY = 'authorizationBearer';

export function useAuth({ onLoggedIn, onLoggedOut, onSessionExpired: onExpired }) {
  const taskService = useTaskActions();
  const [user, setUser] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);

  const startSession = async (signedInUser) => {
    setTokenProvider(idToken);

    if (isRegistrationPending()) {
      taskService.setTask('Inicjalizuje konto...', true);
      try {
        await registerInApp();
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
    await signUp(username, email, password);
    markRegistrationPending();
  };

  const logOut = async () => {
    setTokenProvider(undefined);
    setUser(null);
    clearPendingRegistration();
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    onLoggedOut?.();
    await endSession().catch((error) => console.error('Nie udało się zakończyć sesji Cognito:', error));
  };

  return {
    isRestoring,
    isLoggedIn: user !== null,
    username: user?.name ?? '',
    logIn,
    logOut,
    register,
  };
}
