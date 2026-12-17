// Stand-in for amazon-cognito-identity-js. Tests drive it through `cognito`:
//   cognito.authenticate.mockImplementation((data, callbacks) => callbacks.onSuccess(session()))
// Use with: vi.mock('amazon-cognito-identity-js', () => import('<path>/test/cognitoMock'))

export const cognito = { authenticate: vi.fn(), signUp: vi.fn() };

export function session(name = 'Ala') {
  return { idToken: { jwtToken: 'jwt', payload: { preferred_username: name } } };
}

export class AuthenticationDetails {
  constructor(data) {
    this.data = data;
  }
}

export class CognitoUser {
  constructor(data) {
    this.data = data;
  }
  authenticateUser(details, callbacks) {
    cognito.authenticate(details.data, callbacks);
  }
}

export class CognitoUserPool {
  signUp(...args) {
    cognito.signUp(...args);
  }
}

export class CognitoUserAttribute {
  constructor(data) {
    Object.assign(this, data);
  }
}
