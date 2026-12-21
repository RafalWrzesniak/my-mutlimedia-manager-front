import { useState } from 'react';
import { AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import '../../css/login.css';
import { authErrorMessage } from '../../auth/authErrors';

const Login = ({ onLogIn, onRegister }) => {
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatedPassword, setRepeatedPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [shouldShowMessage, setShouldShowMessage] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [isMessageError, setIsMessageError] = useState(false);
  // Registration checks shown under the field they are about, instead of the general message under the form.
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearInputs = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setRepeatedPassword('');
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        await handleRegister();
      } else {
        await handleLogin();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async () => {
    try {
      await onLogIn(username, password);
    } catch (error) {
      console.error('Błąd logowania:', error);
      handleError(error);
    }
  }

  const handleRegister = async () => {
    if(!isPassingRegistrationInitialValidation()) {
      return;
    }
    try {
      await onRegister(username, email, password);
    } catch (error) {
      console.error('Błąd rejestracji:', error);
      handleError(error);
      return;
    }
    setIsRegistering(false);
    clearInputs();
    setFieldErrors({});
    setShouldShowMessage(true);
    setIsMessageError(false);
    setMessageText('Konto utworzone. Zweryfikuj konto klikając link w wysłanym mailu.')
  };

  const isPassingRegistrationInitialValidation = () => {
    const errors = {};
    if(password !== repeatedPassword) {
      setPassword('');
      setRepeatedPassword('');
      errors.repeatedPassword = 'Hasła muszą być takie same!';
    }
    if(!(new RegExp("^([\\w\\.@_\\- ]{4,32})$").test(username))) {
      errors.username = 'Nazwa użytkownika musi mieć między 4-32 znaki i zawierać tylko litery, cyfry, spacje, podkreślenia i myślniki';
    }
    setFieldErrors(errors);
    setShouldShowMessage(false);
    return Object.keys(errors).length === 0;
  }

  const handleError = (error) => {
    setFieldErrors({});
    const { text, clear } = authErrorMessage(error, { email: isRegistering ? email : username });
    if (clear.includes('password')) {
      setPassword('');
      setRepeatedPassword('');
    }
    if (clear.includes('email')) {
      setEmail('');
    }
    setMessageText(text);
    setShouldShowMessage(true);
    setIsMessageError(true);
  }

  const fieldError = (name) =>
    fieldErrors[name] && (
      <p id={`login-${name}-error`} className="field-error">
        {fieldErrors[name]}
      </p>
    );

  const errorProps = (name) => ({
    'aria-invalid': !!fieldErrors[name],
    'aria-describedby': fieldErrors[name] ? `login-${name}-error` : undefined,
  });

  const passwordType = showPassword ? 'text' : 'password';
  const submitText = isRegistering ? 'Zarejestruj' : 'Zaloguj';

  return (
    <div className='login-container'>
      <img className='login-logo' src='logo.png' alt='' />
      <h2>{isRegistering ? 'Rejestracja' : 'Logowanie'}</h2>
      <form onSubmit={handleSubmit} className='form' noValidate>
        {isRegistering ? (
          <>
            <label className='field'>
              Nazwa użytkownika
              <input
                type="text"
                autoComplete="nickname"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className='input'
                maxLength={32}
                {...errorProps('username')}
              />
            </label>
            {fieldError('username')}
          </>
        ) : (
          <label className='field'>
            Adres email
            <input
              type="email"
              autoComplete="email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className='input'
              maxLength={32}
            />
          </label>
        )}
        {isRegistering && (
          <label className='field'>
            Adres email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className='input'
              maxLength={32}
            />
          </label>
        )}
        <label className='field'>
          Hasło
          <span className='password-wrapper'>
            <input
              type={passwordType}
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className='input'
              maxLength={32}
            />
            <button
              type='button'
              className='show-password unstyled-button'
              aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
              title={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
              onClick={() => setShowPassword((shown) => !shown)}>
              {showPassword ? <AiOutlineEyeInvisible aria-hidden='true' /> : <AiOutlineEye aria-hidden='true' />}
            </button>
          </span>
        </label>
        {isRegistering && (
          <>
            <label className='field'>
              Powtórz hasło
              <input
                type={passwordType}
                autoComplete="new-password"
                value={repeatedPassword}
                onChange={(e) => setRepeatedPassword(e.target.value)}
                className='input'
                maxLength={32}
                {...errorProps('repeatedPassword')}
              />
            </label>
            {fieldError('repeatedPassword')}
          </>
        )}
        {(shouldShowMessage) && (
          <div className={`messageClass${isMessageError ? 'Error' : ''}`}>{messageText}</div>
        )}

        <button type="submit" className='button' disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting && <span className='button-spinner' aria-hidden='true' />}
          {submitText}
        </button>
      </form>
      <p className='toggleText'>
        {isRegistering ? 'Masz już konto?' : 'Nie masz jeszcze konta?'}
        <button
          type='button'
          className='toggleLink unstyled-button'
          onClick={() => {
            setIsRegistering(!isRegistering);
            setShouldShowMessage(false);
            setFieldErrors({});
            clearInputs();
          }}>
          {isRegistering ? 'Zaloguj' : 'Zarejestruj'}
        </button>
      </p>
    </div>
  );
};

export default Login;
