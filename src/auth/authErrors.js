const WEAK_PASSWORD = 'Hasło zbyt proste. Minimum 8 znaków, cyfra, mała i duża litera oraz znak specjalny są wymagane';

export function authErrorMessage(error, { email = '' } = {}) {
  const message = error?.message ?? '';
  switch (error?.name) {
    case 'InvalidPasswordException':
      return { text: WEAK_PASSWORD, clear: ['password'] };
    case 'InvalidParameterException':
      if (message.includes('email')) return { text: 'Nieprawidłowy adres email', clear: ['email'] };
      if (message.includes('USERNAME')) return { text: 'Podaj adres email do zalogowania', clear: [] };
      if (message.includes('password')) return { text: WEAK_PASSWORD, clear: ['password'] };
      break;
    case 'EmptySignInPassword':
      return { text: 'Podaj hasło', clear: [] };
    case 'UsernameExistsException':
      return { text: 'Ten adres email jest już zajęty', clear: ['email'] };
    case 'UserNotFoundException':
      return { text: `Nie znaleziono użytkownika z mailem: ${email}`, clear: ['password'] };
    case 'NotAuthorizedException':
      return { text: `Niepoprawny login lub hasło dla użytkownika: ${email}`, clear: ['password'] };
    case 'UserNotConfirmedException':
      return { text: 'Konto nie jest jeszcze zweryfikowane. Kliknij link w wysłanym mailu.', clear: ['password'] };
    case 'TooManyRequestsException':
    case 'LimitExceededException':
    case 'TooManyFailedAttemptsException':
      return { text: 'Zbyt wiele prób. Spróbuj ponownie za chwilę.', clear: ['password'] };
    case 'NetworkError':
    case 'RequestTimeoutError':
      return { text: 'Brak połączenia z serwerem logowania. Spróbuj ponownie.', clear: [] };
    case 'SignInStepError':
      if (error.step === 'CONFIRM_SIGN_UP') {
        return { text: 'Konto nie jest jeszcze zweryfikowane. Kliknij link w wysłanym mailu.', clear: ['password'] };
      }
      if (error.step === 'RESET_PASSWORD') {
        return { text: 'Hasło do tego konta zostało zresetowane. Skontaktuj się z administratorem.', clear: ['password'] };
      }
      break;
  }
  return { text: 'Coś poszło nie tak. Spróbuj ponownie.', clear: ['password'] };
}
