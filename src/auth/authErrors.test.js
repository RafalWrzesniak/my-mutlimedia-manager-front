import { authErrorMessage } from './authErrors';
import { SignInStepError } from './cognito';
import { cognitoError } from '../test/cognitoMock';

vi.mock('amazon-cognito-identity-js', () => import('../test/cognitoMock'));

const WEAK = /Hasło zbyt proste/;

describe('authErrorMessage', () => {
  it.each([
    ['NotAuthorizedException', 'Incorrect username or password.', 'Niepoprawny login lub hasło dla użytkownika: ala@example.com', ['password']],
    ['UserNotFoundException', 'User does not exist.', 'Nie znaleziono użytkownika z mailem: ala@example.com', ['password']],
    ['UsernameExistsException', 'An account with the given email already exists.', 'Ten adres email jest już zajęty', ['email']],
    ['InvalidParameterException', 'Invalid email address format.', 'Nieprawidłowy adres email', ['email']],
    ['InvalidParameterException', 'Missing required parameter USERNAME', 'Podaj adres email do zalogowania', []],
    ['EmptySignInPassword', 'password is required to signIn', 'Podaj hasło', []],
    ['UserNotConfirmedException', 'User is not confirmed.', /Konto nie jest jeszcze zweryfikowane/, ['password']],
    ['TooManyRequestsException', 'Rate exceeded', /Zbyt wiele prób/, ['password']],
    ['NetworkError', 'Failed to fetch', /Brak połączenia/, []],
  ])('translates %s (%s)', (name, message, text, clear) => {
    const result = authErrorMessage(cognitoError(name, message), { email: 'ala@example.com' });
    expect(result.text).toMatch(text);
    expect(result.clear).toEqual(clear);
  });

  it.each([
    ['InvalidPasswordException', 'Password did not conform with policy: Password not long enough'],
    ['InvalidParameterException', "1 validation error detected: Value at 'password' failed to satisfy constraint"],
  ])('asks for a stronger password on %s', (name, message) => {
    expect(authErrorMessage(cognitoError(name, message))).toEqual({ text: expect.stringMatching(WEAK), clear: ['password'] });
  });

  it('explains a sign-in step the app does not support', () => {
    expect(authErrorMessage(new SignInStepError('CONFIRM_SIGN_UP')).text).toMatch(/Konto nie jest jeszcze zweryfikowane/);
    expect(authErrorMessage(new SignInStepError('RESET_PASSWORD')).text).toMatch(/zresetowane/);
  });

  it('falls back to a generic message', () => {
    expect(authErrorMessage(new Error('boom'))).toEqual({ text: 'Coś poszło nie tak. Spróbuj ponownie.', clear: ['password'] });
    expect(authErrorMessage(new SignInStepError('CONTINUE_SIGN_IN_WITH_TOTP_SETUP')).text).toBe('Coś poszło nie tak. Spróbuj ponownie.');
  });
});
