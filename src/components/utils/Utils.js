import { mediaTypeOf } from '../../config/mediaTypes';

  function tabToApi(tab) {
    return mediaTypeOf(tab)?.api || '';
  }

  function toLocalDate(value) {
    if (value === undefined) {
      return new Date();
    }
    if (value === null) {
      return new Date(NaN);
    }
    const dateOnly = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) {
      return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    }
    return new Date(value);
  }

  function pad(number) {
    return String(number).padStart(2, '0');
  }

  function formatDate(date) {
    const localDate = toLocalDate(date);
    if (Number.isNaN(localDate.getTime())) {
      return 'Invalid date';
    }
    return `${pad(localDate.getDate())}.${pad(localDate.getMonth() + 1)}.${localDate.getFullYear()}`;
  }

  // Today's local date as "YYYY-MM-DD", the format of <input type="date">.
  function todayIsoDate() {
    const today = new Date();
    return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  }
  
  function formatTime(time) {
    if(time < 60) {
      return `${time}min`
    }
    const hours = Math.floor(time / 60);
    const minutes = time % 60;
  
    return `${hours}h ${minutes}min`;
  }

  function listToString(list) {
    let string = '';
    for (let i = 0; i < list.length; i++) {
      if (i > 0) {
        string += ', ';
      }
      string += list[i];
    }
    return string;
  }

   function isDesktop() {
    return window.innerWidth > 600;
   }

  export { tabToApi, formatDate, todayIsoDate, formatTime, listToString, isDesktop }