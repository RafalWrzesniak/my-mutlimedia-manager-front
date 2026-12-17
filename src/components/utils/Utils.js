import { MEDIA_TYPES, mediaTypeOf, mediaTypeOfItem } from '../../config/mediaTypes';

  function tabToApi(tab) {
    return mediaTypeOf(tab)?.api || '';
  }

  function tabToListObjects(list, tab) {
    const type = mediaTypeOf(tab);
    return type ? list[type.itemsKey] : undefined;
  }

  function isAllContentList(list) {
    if('allContentList' in list) {
      return list.allContentList
    }
    const type = mediaTypeOf(list.listType);
    return type ? list[type.allListKey] : undefined;
  }

  function getListsForTab(lists, tab) {
    return lists ? lists
      .filter(list => list.listType === tab)
      .map((list) => {
        let allItems =  list.items ? list.items : tabToListObjects(list, tab);
        return {
          id: list.id,
          name: list.name,
          items: allItems ? allItems.length : null,
          allItems: allItems ? allItems : [],
          listType: list.listType,
          allContentList: isAllContentList(list)
        };
      }) : [];
  }

  function getAllListItems(list) {
    if(list.allItems) {
      return list.allItems;
    }
    const type = MEDIA_TYPES.find((mediaType) => list[mediaType.itemsKey]);
    return type ? list[type.itemsKey] : undefined;
  }

  // Parses like moment(): no argument means now, and a date-only ISO string
  // ("2022-09-28") is a local date (new Date() would read it as UTC midnight).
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

  function isBook(item) {
    return mediaTypeOf('BOOK_LIST').matches(item);
  }

  function isGame(item) {
    return mediaTypeOf('GAME_LIST').matches(item);
  }

  function isMovie(item) {
    return mediaTypeOf('MOVIE_LIST').matches(item);
  }

  function getFinishedOn(item) {
    return item.readOn ? item.readOn : item.watchedOn ? item.watchedOn : item.finishedOn;
  }

  function itemToApi(item) {
    return mediaTypeOfItem(item)?.api || '';
  }

  // Some titles come URL-encoded from the backend. A stray "%" would make decodeURIComponent throw,
  // so fall back to the raw text.
  function decodeTitle(text) {
    if (typeof text !== 'string') {
      return text;
    }
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  }

  // Title to show for any item: Polish title for movies, title otherwise.
  function displayTitle(item) {
    return decodeTitle(item.polishTitle ? item.polishTitle : item.title);
  }

   function isDesktop() {
    return window.innerWidth > 600;
   }

  export { tabToApi, tabToListObjects, getListsForTab, formatDate, todayIsoDate, formatTime, listToString, isAllContentList,
     isBook, isGame, getFinishedOn, itemToApi, isMovie, decodeTitle, displayTitle, isDesktop, getAllListItems}