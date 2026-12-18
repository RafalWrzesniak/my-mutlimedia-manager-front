import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { getListById } from '../components/api/MultimediaManagerApi';
import { mediaTypeOf } from '../config/mediaTypes';
import { getFinishedOn, getListsForTab, isAllContentList } from '../components/utils/Utils';

export const PAGE_SIZE = 30;
export const SEARCH_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 2;
const DEFAULT_SORT = { key: 'createdOn', direction: 'ASC' };

const emptySearch = (tab) => ({ field: mediaTypeOf(tab).defaultSearchField, text: '' });
const pageOf = (items, page) => items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
const pagesFor = (count) => Math.ceil(count / PAGE_SIZE);
const searchParam = (field) => (field === 'titleOrg' ? 'title' : field);

function recentlyFinished(tabLists) {
  return tabLists
    .filter(isAllContentList)
    .flatMap((list) => list.allItems)
    .filter(getFinishedOn)
    .sort((a, b) => new Date(getFinishedOn(b)) - new Date(getFinishedOn(a)))
    .slice(0, PAGE_SIZE);
}

export function useListView(lists, { onLoading, onLoaded, onError }) {
  const [activeTab, setActiveTab] = useState('BOOK_LIST');
  const [chosenListId, setChosenListId] = useState();
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [search, setSearchInput] = useState(() => emptySearch('BOOK_LIST'));
  const [appliedSearch, setAppliedSearch] = useState(search);
  const [page, setPage] = useState(0);
  const [recentlyDone, setRecentlyDone] = useState(false);
  const [serverResult, setServerResult] = useState();

  const tabLists = useMemo(() => getListsForTab(lists, activeTab), [lists, activeTab]);
  const activeList = tabLists.find((list) => list.id === chosenListId) ?? tabLists[0];
  const listId = activeList?.id;
  const listItems = activeList?.allItems;

  const searching = appliedSearch.text.length >= MIN_SEARCH_LENGTH;
  const searchField = searching ? searchParam(appliedSearch.field) : undefined;
  const searchText = searching ? appliedSearch.text : undefined;
  const isDefaultView = sort.key === DEFAULT_SORT.key && sort.direction === DEFAULT_SORT.direction && !searching;
  const fromServer = !recentlyDone && listId !== undefined && !isDefaultView;

  const resetView = (tab) => {
    setSort(DEFAULT_SORT);
    setSearchInput(emptySearch(tab));
    setAppliedSearch(emptySearch(tab));
    setPage(0);
    setRecentlyDone(false);
  };

  useEffect(() => {
    if (search.field === appliedSearch.field && search.text === appliedSearch.text) return;
    const timer = setTimeout(() => {
      setAppliedSearch(search);
      setPage(0);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, appliedSearch]);

  const startLoading = useEffectEvent(() => {
    if (searchText) onLoading('Szukam na tej liście: ' + searchText);
    else onLoading(page > 0 ? 'Pobieram kolejną stronę...' : 'Sortuję listę...');
  });
  const finishLoading = useEffectEvent((result) => {
    setServerResult(result);
    onLoaded();
  });
  const failLoading = useEffectEvent((error) => onError(error));

  useEffect(() => {
    if (!fromServer) return;
    const controller = new AbortController();
    startLoading();
    getListById({
      listId,
      apiType: mediaTypeOf(activeTab).api,
      page,
      direction: sort.direction,
      sortKey: sort.key,
      pageSize: PAGE_SIZE,
      propertyName: searchField,
      valueToFind: searchText,
      signal: controller.signal,
    })
      .then((data) => {
        finishLoading({
          listId,
          items: data[mediaTypeOf(activeTab).itemsKey] ?? [],
          totalPages: pagesFor(data.productsNumber),
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) failLoading(error);
      });
    return () => controller.abort();
  }, [fromServer, listId, activeTab, page, sort.key, sort.direction, searchField, searchText, listItems]);

  let items;
  let totalPages;
  if (recentlyDone) {
    items = recentlyFinished(tabLists);
    totalPages = 1;
  } else if (fromServer && serverResult?.listId === listId) {
    items = serverResult.items;
    totalPages = serverResult.totalPages;
  } else {
    items = pageOf(listItems ?? [], page);
    totalPages = pagesFor(listItems?.length ?? 0);
  }

  return {
    activeTab,
    tabLists,
    activeList,
    sort,
    search,
    page,
    recentlyDone,
    items,
    totalPages,
    selectTab: (tab) => {
      setActiveTab(tab);
      setChosenListId(undefined);
      resetView(tab);
    },
    selectList: (id) => {
      setChosenListId(id);
      resetView(activeTab);
    },
    setSortKey: (key) => {
      setSort((current) => ({ ...current, key }));
      setPage(0);
    },
    toggleSortDirection: () => {
      setSort((current) => ({ ...current, direction: current.direction === 'ASC' ? 'DESC' : 'ASC' }));
      setPage(0);
    },
    setSearch: (field, text) => setSearchInput({ field, text }),
    toggleRecentlyDone: () => {
      resetView(activeTab);
      setRecentlyDone(!recentlyDone);
    },
    setPage,
  };
}
