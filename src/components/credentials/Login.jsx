import { useState } from 'react';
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

  const clearInputs = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setRepeatedPassword('');
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(isRegistering) {   
      handleRegister();   
    } else {
      handleLogin();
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
    setShouldShowMessage(true);
    setIsMessageError(false);
    setMessageText('Konto utworzone. Zweryfikuj konto klikając link w wysłanym mailu.')
  };

  const isPassingRegistrationInitialValidation = () => {
    if(password !== repeatedPassword) {
      setPassword('');
      setRepeatedPassword('');
      setShouldShowMessage(true);
      setIsMessageError(true);
      setMessageText('Hasła muszą być takie same!')
      return false;
    }
    if(!(new RegExp("^([\\w\\.@_\\- ]{4,32})$").test(username))) {
      setMessageText('Nazwa użytkownika musi mieć między 4-32 znaki i zawierać tylko litery, cyfry, spacje, podkreślenia i myślniki')
      setShouldShowMessage(true);
      setIsMessageError(true);
      return false;
    }
    return true;
  }

  const handleError = (error) => {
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

  return (
    <div className='login-container'>
      <h2>{isRegistering ? 'Rejestracja' : 'Logowanie'}</h2>
      <form onSubmit={handleSubmit} className='form'>
      <input
          type="text"
          placeholder={isRegistering ? "Nazwa użytkownika" : "Adres email"}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className='input'
          maxLength={32}
        />
        {(isRegistering) && (<input
          type="text"
          placeholder="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className='input'
          maxLength={32}
        />)}
        <input
          type="password"
          placeholder="Hasło"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className='input'
          maxLength={32}
        />
        {(isRegistering) && (
          <input
          type="password"
          placeholder="Powtórz hasło"
          value={repeatedPassword}
          onChange={(e) => setRepeatedPassword(e.target.value)}
          className='input'
          maxLength={32}
        />
        )}
        {(shouldShowMessage) && (
          <div className={`messageClass${isMessageError ? 'Error' : ''}`}>{messageText}</div>
        )}

        <button type="submit" className='button'>
          {isRegistering ? 'Zarejestruj' : 'Zaloguj'}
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
            clearInputs();
          }}>
          {isRegistering ? 'Zaloguj' : 'Zarejestruj'}
        </button>
      </p>
    </div>
  );
};

export default Login;
