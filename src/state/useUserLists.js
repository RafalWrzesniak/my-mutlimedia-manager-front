import { useEffect, useReducer, useRef } from 'react';
import { mediaTypeOf } from '../config/mediaTypes';
import SynchronizationService from '../components/utils/SynchronizationService';
import { toServerItem } from './normalize';

const itemsKeyOf = (list) => mediaTypeOf(list.listType).itemsKey;
const itemsOf = (list) => list[itemsKeyOf(list)] ?? [];
const withItems = (list, items) => ({ ...list, [itemsKeyOf(list)]: items });
const byName = (a, b) => a.name.localeCompare(b.name);

export function userListsReducer(lists, action) {
  switch (action.type) {
    case 'listsLoaded':
      return action.lists;
    case 'listCreated':
      return [...lists, action.list].sort(byName);
    case 'listRenamed':
      return lists.map((list) => (list.id === action.listId ? { ...list, name: action.name } : list));
    case 'listRemoved':
      return lists.filter((list) => list.id !== action.listId);
    case 'itemAdded':
      return lists.map((list) => (list.id === action.listId ? withItems(list, [...itemsOf(list), action.item]) : list));
    case 'itemRemoved':
      return lists.map((list) =>
        list.id === action.listId
          ? withItems(
              list,
              itemsOf(list).filter((item) => item.id !== action.itemId),
            )
          : list,
      );
    case 'itemUpdated':
      return lists.map((list) =>
        itemsOf(list).some((item) => item.id === action.item.id)
          ? withItems(
              list,
              itemsOf(list).map((item) => (item.id === action.item.id ? action.item : item)),
            )
          : list,
      );
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

export function listsContainingItem(lists, itemId) {
  return lists.filter((list) => itemsOf(list).some((item) => item.id === itemId));
}

export function useUserLists() {
  const [lists, dispatch] = useReducer(userListsReducer, []);
  const changedListIds = useRef(new Set());

  useEffect(() => {
    if (changedListIds.current.size === 0) {
      return;
    }
    const listIds = [...changedListIds.current];
    changedListIds.current.clear();
    SynchronizationService().storeAndSendSyncInfo(listIds, lists);
  }, [lists]);

  const change = (action, listIds) => {
    listIds.forEach((id) => changedListIds.current.add(id));
    dispatch(action);
  };

  return {
    lists,
    loadLists: (loaded) => dispatch({ type: 'listsLoaded', lists: loaded }),
    createList: (list) => change({ type: 'listCreated', list }, [list.id]),
    renameList: (listId, name) => change({ type: 'listRenamed', listId, name }, [listId]),
    removeList: (listId) => change({ type: 'listRemoved', listId }, [listId]),
    addItem: (listId, item) => change({ type: 'itemAdded', listId, item: toServerItem(item) }, [listId]),
    removeItem: (listId, itemId) => change({ type: 'itemRemoved', listId, itemId }, [listId]),
    updateItem: (item) =>
      change(
        { type: 'itemUpdated', item: toServerItem(item) },
        listsContainingItem(lists, item.id).map((list) => list.id),
      ),
  };
}
