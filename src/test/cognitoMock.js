// Stand-in for amazon-cognito-identity-js 10. Keeps one session in memory, like the library keeps it in storage.
// Use with: vi.mock('amazon-cognito-identity-js', () => import('<path>/test/cognitoMock'))

let session;

function tokensOf(current) {
  return {
    idToken: { payload: { sub: `sub-${current.name}`, preferred_username: current.name }, toString: () => current.token },
  };
}

export const cognito = {
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  fetchAuthSession: vi.fn(),
  nextUser: 'Ala',

  // Restores the default behaviour: signIn succeeds as `nextUser` and stores the session.
  reset() {
    session = undefined;
    cognito.nextUser = 'Ala';
    cognito.signIn.mockReset().mockImplementation(async () => {
      session = { name: cognito.nextUser, token: 'jwt' };
      return { isSignedIn: true, nextStep: { signInStep: 'DONE' } };
    });
    cognito.signUp.mockReset().mockResolvedValue({ isSignUpComplete: false, userId: 'sub-1' });
    cognito.signOut.mockReset().mockImplementation(async () => {
      session = undefined;
    });
    cognito.fetchAuthSession.mockReset().mockImplementation(async () => ({
      tokens: session ? tokensOf(session) : undefined,
    }));
  },

  // A session stored by an earlier visit, as if the page was reloaded.
  storeSession(name = 'Ala', token = 'jwt') {
    session = { name, token };
  },

  // The library dropped the session, e.g. because the refresh token was rejected.
  dropSession() {
    session = undefined;
  },
};

export function cognitoError(name, message = name) {
  const error = new Error(message);
  error.name = name;
  return error;
}

export class UserAlreadyAuthenticatedException extends Error {
  constructor() {
    super('There is already a signed in user.');
    this.name = 'UserAlreadyAuthenticatedException';
  }
}

export class CognitoAuth {
  signIn(input) {
    return cognito.signIn(input);
  }
  signUp(input) {
    return cognito.signUp(input);
  }
  signOut(input) {
    return cognito.signOut(input);
  }
  fetchAuthSession(options) {
    return cognito.fetchAuthSession(options);
  }
}
