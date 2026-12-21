import { mediaTypeByApi } from '../../config/mediaTypes';
import { http } from './httpClient';

// Every function resolves with the response body and rejects when the request fails.

async function getData(url, params, signal) {
  const response = await http.get(url, { params, signal });
  return response.data;
}

async function postData(url, params, body = {}, options = {}) {
  const response = await http.post(url, body, { params, ...options });
  return response.data;
}

async function deleteData(url, params) {
  const response = await http.delete(url, { params });
  return response.data;
}

// The backend takes the user's id, name and email from the ID token, never from the request.
export const registerInApp = () => postData('/user/register');

// The first request of a session, so the one most likely to hit a cold Lambda; it only reads, so it may be repeated.
export const getUserListInfo = (syncRequest) =>
  postData('/user/lists', undefined, syncRequest, { retryable: true });

export const sendSyncInfo = (syncInfo) => postData('/user/sync', undefined, syncInfo);

export const getListById = ({
  listId,
  apiType,
  page,
  direction,
  sortKey,
  pageSize,
  propertyName,
  valueToFind,
  signal,
}) =>
  getData(
    `/${apiType}/list`,
    {
      listId,
      direction: direction || 'ASC',
      sortKey: sortKey || 'id',
      page: page || 0,
      pageSize: pageSize || 30,
      propertyName: propertyName || undefined,
      value: valueToFind || undefined,
    },
    signal,
  );

// `variant` is the book format or the game platform; movies have none.
export function createItemFromUrl(apiType, url, listId, variant) {
  const type = mediaTypeByApi(apiType);
  const params = { url, listId: listId || undefined };
  if (type.variant) {
    params[type.variant.param] = variant || undefined;
  }
  return postData(type.createPath, params);
}

export const createNewList = (listName, apiType) => postData(`/${apiType}/list`, { listName });

export const renameListOnServer = (newListName, listId, apiType) =>
  postData(`/${apiType}/list/rename`, { listId, newListName });

export const removeListFromUser = (listId, apiType) => deleteData(`/${apiType}/list`, { listId });

export const addItemToList = (itemId, listId, apiType) =>
  postData(`/${apiType}/list/add`, { listId, productId: itemId });

export const removeItemFromList = (itemId, listId, apiType) =>
  deleteData(`/${apiType}/list/remove`, { listId, productId: itemId });

// Saves the user's own choice for an item (book format, game platform), see `variant` in mediaTypes.
export function saveVariant(apiType, itemId, value) {
  const { variant } = mediaTypeByApi(apiType);
  return postData(variant.savePath, { [variant.saveIdParam]: itemId, [variant.param]: value });
}

export const finishItem = (itemId, finishDate, spentTime, apiType) =>
  apiType === 'game'
    ? postData('/game/finishGame', { gameId: itemId, finishDate, playedHours: spentTime })
    : postData(`/${apiType}/finish`, { id: itemId, finishDate });
