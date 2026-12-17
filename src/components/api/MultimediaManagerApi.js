import { get, post, deleteCall } from './AxiosApi';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

// Builds an API URL with every query parameter encoded. Parameters that are undefined or null are left out.
function apiUrl(path, params = {}) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      query.append(name, value);
    }
  }
  const queryString = query.toString();
  return `${API_URL}${path}${queryString ? `?${queryString}` : ''}`;
}

function getResponseData(response) {
  return response ? response.data : null;
}

const registerInApp = async (userId, preferredUsername, email, onSuccess = () => {}, onFailure = () => {}) => {
  await post(apiUrl('/user/register', { username: userId, preferredUsername, email }), {}, onSuccess, onFailure);
};

const getUserListInfo = async (syncInfo) => {
  const response = await post(apiUrl('/user/lists'), syncInfo);
  return getResponseData(response);
};

const getListById = async (
  listId,
  apiType,
  page,
  direction,
  sortKey,
  pageSize,
  propertyName,
  valueToFind,
  onSuccess = () => {},
  onFailure = () => {},
) => {
  const url = apiUrl(`/${apiType}/list`, {
    listId,
    direction: direction || 'ASC',
    sortKey: sortKey || 'id',
    page: page || 0,
    pageSize: pageSize || 30,
    propertyName: propertyName || undefined,
    value: valueToFind || undefined,
  });
  const response = await get(url, onSuccess, onFailure);
  return getResponseData(response);
};

const createBookFromUrl = (bookUrl, listId, bookFormat, onSuccess = () => {}, onFailure = () => {}) => {
  const url = apiUrl('/book/createBookUrl', {
    url: bookUrl,
    listId: listId || undefined,
    bookFormat: bookFormat || undefined,
  });
  post(url, {}, onSuccess, onFailure);
};

const createGameFromUrl = (gameUrl, listId, platform, onSuccess = () => {}, onFailure = () => {}) => {
  const url = apiUrl('/game/createGameUrl', {
    url: gameUrl,
    listId: listId || undefined,
    gamePlatform: platform || undefined,
  });
  post(url, {}, onSuccess, onFailure);
};

const createMovieFromUrl = (movieUrl, listId, onSuccess = () => {}, onFailure = () => {}) => {
  post(apiUrl('/movie/create', { url: movieUrl, listId: listId || undefined }), {}, onSuccess, onFailure);
};

const createNewList = async (listName, apiType, onSuccess = () => {}, onFailure = () => {}) => {
  post(apiUrl(`/${apiType}/list`, { listName }), {}, onSuccess, onFailure);
};

const addItemToList = async (itemId, listId, apiType, onSuccess = () => {}) => {
  post(apiUrl(`/${apiType}/list/add`, { listId, productId: itemId }), {}, onSuccess);
};

const removeItemFromList = async (itemId, listId, apiType, onSuccess = () => {}) => {
  deleteCall(apiUrl(`/${apiType}/list/remove`, { listId, productId: itemId }), onSuccess);
};

const setBookFormat = async (bookId, bookFormat, onSuccess = () => {}) => {
  post(apiUrl('/book/format', { bookId, bookFormat }), {}, onSuccess);
};

const setGamePlatform = async (gameId, gamePlatform, onSuccess = () => {}) => {
  post(apiUrl('/game/platform', { gameId, gamePlatform }), {}, onSuccess);
};

const finishItem = async (itemId, finishDate, spentTime, apiType, onSuccess = () => {}) => {
  const url =
    apiType === 'game'
      ? apiUrl('/game/finishGame', { gameId: itemId, finishDate, playedHours: spentTime })
      : apiUrl(`/${apiType}/finish`, { id: itemId, finishDate });
  await post(url, {}, onSuccess);
};

const renameListOnServer = async (newListName, listId, apiType, onSuccess = () => {}, onFailure = () => {}) => {
  post(apiUrl(`/${apiType}/list/rename`, { listId, newListName }), {}, onSuccess, onFailure);
};

const removeListFromUser = async (listId, apiType, onSuccess = () => {}, onFailure = () => {}) => {
  deleteCall(apiUrl(`/${apiType}/list`, { listId }), onSuccess, onFailure);
};

const sendSyncInfo = async (syncInfo, onSuccess = () => {}, onFailure = () => {}) => {
  await post(apiUrl('/user/sync'), syncInfo, onSuccess, onFailure);
};

export {
  getUserListInfo,
  getListById,
  createBookFromUrl,
  createGameFromUrl,
  removeListFromUser,
  createMovieFromUrl,
  createNewList,
  sendSyncInfo,
  addItemToList,
  removeItemFromList,
  setBookFormat,
  setGamePlatform,
  finishItem,
  registerInApp,
  renameListOnServer,
};
