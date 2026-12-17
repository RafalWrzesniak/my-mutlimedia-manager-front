  function tabToApi(tab) {
    const tabToApiMap = {
      BOOK_LIST: 'book',
      MOVIE_LIST: 'movie',
      GAME_LIST: 'game',
    };  
    return tabToApiMap[tab] || '';
  }

  function tabToListObjects(list, tab) {
    if(tab === 'BOOK_LIST')
      return list.bookWithUserDetailsDtos;
    if(tab === 'MOVIE_LIST')
      return list.movieWithUserDetailsDtos
    if(tab === 'GAME_LIST')
      return list.gameWithUserDetailsDtos;    
  }

  function isAllContentList(list) {
    if('allContentList' in list) {
      return list.allContentList
    }
    if(list.listType === 'BOOK_LIST')
      return list.allBooksList;
    if(list.listType === 'MOVIE_LIST')
      return list.allMoviesList
    if(list.listType === 'GAME_LIST')
      return list.allGamesList;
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
    if(list.bookWithUserDetailsDtos) {
          return list.bookWithUserDetailsDtos;
    }
    if(list.movieWithUserDetailsDtos) {
          return list.movieWithUserDetailsDtos;
    }
    if(list.gameWithUserDetailsDtos) {
          return list.gameWithUserDetailsDtos;
    }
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
    return item.id.includes('lubimyczytac') || item.lubimyCzytacUrl || item.numberOfPages;
  }

  function isGame(item) {
    return item.id.includes('gry-online') || item.gryOnlineUrl || item.studio;
  }

  function isMovie(item) {
    return item.id.includes('filmweb') || item.filmwebUrl || item.plotLocal;
  }

  function getFinishedOn(item) {
    return item.readOn ? item.readOn : item.watchedOn ? item.watchedOn : item.finishedOn;
  }

  function itemToApi(item) {
    if(isBook(item)) {
      return 'book';
    } 
    if(isMovie(item)) {
      return 'movie';
    }
    if(isGame(item)) {
      return 'game';
    }
    return '';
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