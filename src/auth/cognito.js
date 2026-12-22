import { CognitoAuth, UserAlreadyAuthenticatedException } from 'amazon-cognito-identity-js';

let auth;

function cognito() {
  auth ??= new CognitoAuth({
    userPoolId: import.meta.env.VITE_USER_POOL_ID,
    clientId: import.meta.env.VITE_CLIENT_ID,
  });
  return auth;
}

export class SignInStepError extends Error {
  constructor(step) {
    super(`Sign-in needs another step: ${step}`);
    this.name = 'SignInStepError';
    this.step = step;
  }
}

async function startSignIn(email, password) {
  try {
    return await cognito().signIn({ username: email, password });
  } catch (error) {
    if (!(error instanceof UserAlreadyAuthenticatedException)) throw error;
    await cognito().signOut();
    return cognito().signIn({ username: email, password });
  }
}

export async function signIn(email, password) {
  const { isSignedIn, nextStep } = await startSignIn(email, password);
  if (!isSignedIn) {
    throw new SignInStepError(nextStep.signInStep);
  }
  return currentUser();
}

export async function currentUser() {
  const { tokens } = await cognito().fetchAuthSession();
  const payload = tokens?.idToken?.payload;
  return payload ? { id: payload.sub, name: payload.preferred_username } : undefined;
}

export async function idToken() {
  const { tokens } = await cognito().fetchAuthSession();
  return tokens?.idToken?.toString();
}

export async function signUp(username, email, password) {
  const { userId } = await cognito().signUp({
    username: email,
    password,
    options: { userAttributes: { email, preferred_username: username } },
  });
  return { userId };
}

export function endSession() {
  return cognito().signOut();
}
