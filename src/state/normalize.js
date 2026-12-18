import { mediaTypeOf } from '../config/mediaTypes';

export function decodeTitle(text) {
  if (typeof text !== 'string') {
    return text;
  }
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

const NO_ITEMS = [];
const normalizedItems = new WeakMap();
const normalizedArrays = new WeakMap();

export function normalizeItem(serverItem, listType) {
  const cached = normalizedItems.get(serverItem);
  if (cached) return cached;
  const { [mediaTypeOf(listType).finishedKey]: finishedOn, ...fields } = serverItem;
  const item = {
    ...fields,
    type: listType,
    displayTitle: decodeTitle(serverItem.polishTitle || serverItem.title),
    finishedOn: finishedOn ?? null,
  };
  normalizedItems.set(serverItem, item);
  return item;
}

export function normalizeItems(serverItems = NO_ITEMS, listType) {
  const cached = normalizedArrays.get(serverItems);
  if (cached) return cached;
  const items = serverItems.map((item) => normalizeItem(item, listType));
  normalizedArrays.set(serverItems, items);
  return items;
}

export function toServerItem(item) {
  // eslint-disable-next-line no-unused-vars
  const { type, displayTitle, finishedOn, ...fields } = item;
  return finishedOn ? { ...fields, [mediaTypeOf(type).finishedKey]: finishedOn } : fields;
}

export function normalizeList(serverList) {
  const type = mediaTypeOf(serverList.listType);
  return {
    id: serverList.id,
    name: serverList.name,
    listType: serverList.listType,
    isAllList: !!serverList[type.allListKey],
    items: normalizeItems(serverList[type.itemsKey], serverList.listType),
  };
}

export function listsOfTab(serverLists, listType) {
  return serverLists.filter((list) => list.listType === listType).map(normalizeList);
}
