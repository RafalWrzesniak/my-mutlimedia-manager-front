import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { getListById } from '../components/api/MultimediaManagerApi';
import { mediaTypeOf } from '../config/mediaTypes';
import { listsOfTab, normalizeItems } from './normalize';

export const PAGE_SIZE = 30;
export const SEARCH_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 2;
const DEFAULT_SORT = { key: 'createdOn', direction: 'ASC' };

const emptySearch = (tab) => ({ field: mediaTypeOf(tab).defaultSearchField, text: '' });

// About PAGE_SIZE items, rounded up to whole rows, so the last row of a page is never half empty:
// 10 columns give 30, 7 columns 35 (the same 5 rows 30 items would take), 3 columns 30.
export const pageSizeFor = (columns) => (columns ? Math.ceil(PAGE_SIZE / columns) * columns : PAGE_SIZE);

// A page is kept as the index of its first item, so a new page size (other number of columns)
// only adds or removes items at its end. Its number counts the pages "Wstecz" and "Dalej" reach.
const pagesBefore = (start, pageSize) => Math.ceil(start / pageSize);
const pagesFor = (count, start, pageSize) =>
  pagesBefore(start, pageSize) + Math.max(1, Math.ceil((count - start) / pageSize));
const searchParam = (field) => (field === 'titleOrg' ? 'title' : field);

function recentlyFinished(tabLists, pageSize) {
  return tabLists
    .filter((list) => list.isAllList)
    .flatMap((list) => list.items)
    .filter((item) => item.finishedOn)
    .sort((a, b) => new Date(b.finishedOn) - new Date(a.finishedOn))
    .slice(0, pageSize);
}

// The server pages by page number: a start that is not a multiple of the page size is fetched
// from the beginning and cut.
function serverPage(start, pageSize) {
  return start % pageSize === 0
    ? { page: start / pageSize, pageSize, skip: 0 }
    : { page: 0, pageSize: start + pageSize, skip: start };
}

export function useListView(lists, { onLoading, onLoaded, onError }, pageSize = PAGE_SIZE) {
  const [activeTab, setActiveTab] = useState('BOOK_LIST');
  const [chosenListId, setChosenListId] = useState();
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [search, setSearchInput] = useState(() => emptySearch('BOOK_LIST'));
  const [appliedSearch, setAppliedSearch] = useState(search);
  const [start, setStart] = useState(0);
  const [recentlyDone, setRecentlyDone] = useState(false);
  const [serverResult, setServerResult] = useState();

  const tabLists = useMemo(() => listsOfTab(lists, activeTab), [lists, activeTab]);
  const activeList = tabLists.find((list) => list.id === chosenListId) ?? tabLists[0];
  const listId = activeList?.id;
  const listItems = activeList?.items;

  const searching = appliedSearch.text.length >= MIN_SEARCH_LENGTH;
  const searchField = searching ? searchParam(appliedSearch.field) : undefined;
  const searchText = searching ? appliedSearch.text : undefined;
  const isDefaultView = sort.key === DEFAULT_SORT.key && sort.direction === DEFAULT_SORT.direction && !searching;
  const fromServer = !recentlyDone && listId !== undefined && !isDefaultView;

  const resetView = (tab) => {
    setSort(DEFAULT_SORT);
    setSearchInput(emptySearch(tab));
    setAppliedSearch(emptySearch(tab));
    setStart(0);
    setRecentlyDone(false);
  };

  useEffect(() => {
    if (search.field === appliedSearch.field && search.text === appliedSearch.text) return;
    const timer = setTimeout(() => {
      setAppliedSearch(search);
      setStart(0);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, appliedSearch]);

  const startLoading = useEffectEvent(() => {
    if (searchText) onLoading('Szukam na tej liście: ' + searchText);
    else onLoading(start > 0 ? 'Pobieram kolejną stronę...' : 'Sortuję listę...');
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
    const request = serverPage(start, pageSize);
    getListById({
      listId,
      apiType: mediaTypeOf(activeTab).api,
      page: request.page,
      direction: sort.direction,
      sortKey: sort.key,
      pageSize: request.pageSize,
      propertyName: searchField,
      valueToFind: searchText,
      signal: controller.signal,
    })
      .then((data) => {
        finishLoading({
          listId,
          items: normalizeItems(data[mediaTypeOf(activeTab).itemsKey], activeTab).slice(request.skip),
          count: data.productsNumber,
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) failLoading(error);
      });
    return () => controller.abort();
  }, [fromServer, listId, activeTab, start, pageSize, sort.key, sort.direction, searchField, searchText, listItems]);

  let items;
  let count;
  if (recentlyDone) {
    items = recentlyFinished(tabLists, pageSize);
  } else if (fromServer && serverResult?.listId === listId) {
    items = serverResult.items;
    count = serverResult.count;
  } else {
    items = (listItems ?? []).slice(start, start + pageSize);
    count = listItems?.length ?? 0;
  }
  const page = recentlyDone ? 0 : pagesBefore(start, pageSize);
  const totalPages = recentlyDone ? 1 : pagesFor(count, start, pageSize);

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
      setStart(0);
    },
    toggleSortDirection: () => {
      setSort((current) => ({ ...current, direction: current.direction === 'ASC' ? 'DESC' : 'ASC' }));
      setStart(0);
    },
    setSearch: (field, text) => setSearchInput({ field, text }),
    toggleRecentlyDone: () => {
      resetView(activeTab);
      setRecentlyDone(!recentlyDone);
    },
    // One page back or forward from the current first item ("Wstecz" never goes before the first item).
    setPage: (newPage) => setStart((current) => Math.max(0, current + (newPage - page) * pageSize)),
  };
}
