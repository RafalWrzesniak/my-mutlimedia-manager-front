import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from './auth/useAuth';
import { useUserLists } from './state/useUserLists';
import Toolbar from './components/views/Toolbar';
import Sidebar from './components/views/Sidebar';
import TabMenu from './components/views/TabMenu';
import Content from './components/views/Content';
import Paginator from './components/views/Paginator';
import { getListById, getUserListInfo } from './components/api/MultimediaManagerApi';
import {
  tabToApi,
  tabToListObjects,
  getListsForTab,
  displayTitle,
  isDesktop,
  getAllListItems,
  isAllContentList,
  getFinishedOn
} from './components/utils/Utils';
import InitLoader from './components/utils/InitLoader';
import TaskServiceDisplay from './components/utils/TaskServiceDisplay';
import TaskService from './components/utils/TaskService';
import SynchronizationService from './components/utils/SynchronizationService';
import AddItemDialog from './components/views/dialog/AddItemDialog';
import ReactModal from 'react-modal';
import DetailedWindow from './components/views/detailed/DetailedWindow';
import { mediaTypeOfItem } from './config/mediaTypes';
import Login from './components/credentials/Login';
import { CgProfile } from 'react-icons/cg';
import { AiOutlineMenu } from "react-icons/ai";
import Modal from 'react-modal';
import {RingLoader} from "react-spinners";
import { MdBrowserUpdated } from "react-icons/md";
import RegularButton from './components/basic/RegularButton';

ReactModal.setAppElement('#root');

const PAGE_SIZE = 30;

const App = () => {
  const toolbarRef = useRef(null);  
  const [activeTab, setActiveTab] = useState('BOOK_LIST');
  const [activeList, setActiveList] = useState();
  const [displayedItems, setDisplayedItemsFunc] = useState([]);
  const [activeItem, setActiveItem] = useState();
  const [rememberedList, setRememberedList] = useState();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMobileSideBarOpen, setIsMobileSideBarOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sortKey, setSortKey] = useState('createdOn');
  const [sortDirection, setSortDirection] = useState('ASC');
  const [searchInputData, setSearchInputData] = useState({});
  const [initLoading, setInitLoading] = useState(true);
  const [waitingForSync, setWaitingForSync] = useState(true);
  const [showTitle, setShowTitle] = useState(false);
  const [currentListName, setCurrentListName] = useState('');

  const taskService = TaskService();
  const synchronizationService = SynchronizationService();
  const userLists = useUserLists();
  const tabLists = useMemo(() => getListsForTab(userLists.lists, activeTab), [userLists.lists, activeTab]);

  const activeTabRef = useRef(activeTab);
  const activeListRef = useRef(activeList);
  useEffect(() => {
    activeTabRef.current = activeTab;
    activeListRef.current = activeList;
  }, [activeTab, activeList]);

  const { isLoggedIn, username, logIn, register } = useAuth({
    taskService,
    onLoggedIn: () => fetchInitialData(),
    onSessionExpired: () => {
      setActiveItem(undefined);
      taskService.setTask('Sesja wygasła, zaloguj się ponownie');
    },
  });

  const handlePageChange = async (page) => {
    setCurrentPage(page);
    // Switching lists clears sortKey/sortDirection, which also means the default order (createdOn, ASC).
    const isDefaultSort = (!sortKey || sortKey === 'createdOn') && (!sortDirection || sortDirection === 'ASC');
    if(isDefaultSort && !searchInputData.propertyName && !searchInputData.valueToFind) {
      let currentList = tabLists.filter(listFromTab => listFromTab.id === activeList)[0];
      setDisplayedItemsWithPage(currentList.allItems, page)
    } else {
      taskService.setTask('Pobieram kolejną stronę...', true)
      try {
        const data = await getListById({
          listId: activeList,
          apiType: tabToApi(activeTab),
          page,
          direction: sortDirection,
          sortKey,
          pageSize: PAGE_SIZE,
          propertyName: searchInputData.propertyName,
          valueToFind: searchInputData.valueToFind,
        });
        taskService.clearTask()
        setDisplayedItemsFunc(tabToListObjects(data, activeTab));
      } catch (error) {
        taskService.setError(error, 'Nie udało się pobrać danych :( Spróbuj odświeżyć stronę');
      }
    }
  };

  const setDisplayedItemsWithPage = (items, pageNumber) => {
    let startIndex = pageNumber * PAGE_SIZE;
    let endIndex = startIndex + PAGE_SIZE;
    if (endIndex > items.length) {
      endIndex = items.length;
    }
    let finalItems = items.slice(startIndex, endIndex);
    setDisplayedItemsFunc(finalItems);
  }

  const setDisplayedItems = (items) => {
    setDisplayedItemsWithPage(items, currentPage)
  }

  useEffect(() => {
    async function fetchSortedData() {
      if(sortKey && !sortDirection) {
        setSortDirection('ASC');
      }
      if(!sortKey && sortDirection) {
        setSortKey('createdOn');

      }
      if(!activeList || !(sortKey && sortDirection)) {
        return;
      }
      let currentList = tabLists.filter(listFromTab => listFromTab.id === activeList)[0];
      taskService.setTask('Sortuję listę...', true);
      try {
        const data = await getListById({
          listId: currentList.id,
          apiType: tabToApi(activeTab),
          page: 0,
          direction: sortDirection,
          sortKey,
          pageSize: PAGE_SIZE,
          propertyName: searchInputData.propertyName,
          valueToFind: searchInputData.valueToFind,
        });
        setDisplayedItemsFunc(tabToListObjects(data, activeTab));
        setTotalPages(Math.ceil(data.productsNumber / PAGE_SIZE));
        setCurrentPage(0);
        taskService.clearTask();
      } catch (error) {
        taskService.setError(error, 'Nie udało się pobrać danych :( Spróbuj odświeżyć stronę');
      }
    }
    fetchSortedData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortKey, sortDirection]);

  
  useEffect(() => {
    if(username) {
      setSearchInputData({})
      let currentList = tabLists.length > 0 ? tabLists[0] : null;
      setActiveItem(undefined);
      if(currentList) {
        setCurrentListName(currentList.name)
        setActiveList(currentList.id);
        setCurrentPage(0);
        setTotalPages(Math.ceil((currentList.items)/PAGE_SIZE));
        setDisplayedItemsWithPage(currentList.allItems, 0)
      }
      toolbarRef.current.turnOffRecentlyDoneButton();
      toolbarRef.current.clearSearchInput();
      toolbarRef.current.restartSorting(activeTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab])

  const handleListChange = async (listId, listsToChooseFrom = tabLists) => {
    if(!listId) return;
    let newList = listsToChooseFrom.find(listFromTab => listFromTab.id === listId);
    setActiveList(newList.id);
    setDisplayedItemsWithPage(newList.allItems, 0)
    setCurrentPage(0);
    setTotalPages(Math.ceil((newList.items)/PAGE_SIZE));
    setIsMobileSideBarOpen(false)
    toolbarRef.current.turnOffRecentlyDoneButton();
    toolbarRef.current.clearSearchInput();
    toolbarRef.current.restartSorting(activeTab);
    setSortKey(undefined);
    setSortDirection(undefined);
    setSearchInputData({})
    setCurrentListName(newList.name)
    if(!isDesktop()) {
      setActiveItem(undefined);
    }
  };

  const handleItemChange = (item) => {
    if(!activeItem || item.id !== activeItem.id) {
      setActiveItem(item)
    } else {
      setActiveItem(undefined) 
    }    
  };

  const recentlyDoneHandler = async () => {
    if((activeList && activeList !== -1) || searchInputData.propertyName) {
      toolbarRef.current.clearSearchInput();
      setSearchInputData({})
      let recentlyDoneItems = findRecentlyDone()
      setDisplayedItems(recentlyDoneItems)
      if(activeList !== -1) {
        setRememberedList(activeList)
      }
      setActiveList(-1);
      setCurrentPage(0);
      setTotalPages(1)
    } else if(activeList) {
      handleListChange(rememberedList)
    }
  }

  const findRecentlyDone = () => {
    return tabLists
        .filter(list => isAllContentList(list))
        .flatMap(list => getAllListItems(list))
        .filter(item => getFinishedOn(item))
        .sort((a, b) => new Date(getFinishedOn(b)) - new Date(getFinishedOn(a)))
        .slice(0, 30)
  }

  const handleInputSearch = async (propertyName, valueToFind) => {
    if(searchInputData.valueToFind && valueToFind.length === 0) {
      setSearchInputData({})
      handleListChange(activeList);
      return;
    }
    if(valueToFind.length >= 2) {
      let currentList = tabLists.filter(listFromTab => listFromTab.id === activeList)[0];
      if(propertyName === 'titleOrg') {
        propertyName = 'title'
      }
      setSearchInputData({
        propertyName: propertyName,
        valueToFind: valueToFind
      })
      setTimeout(async function(){
        taskService.setTask('Szukam na tej liście: ' + valueToFind, true);
        let data;
        try {
          data = await getListById({
            listId: currentList.id,
            apiType: tabToApi(activeTab),
            page: 0,
            direction: sortDirection,
            sortKey,
            pageSize: PAGE_SIZE,
            propertyName,
            valueToFind,
          });
        } catch (error) {
          taskService.setError(error, 'Nie udało się pobrać danych :( Spróbuj odświeżyć stronę');
          return;
        }
        setSearchInputData(prevState => {
          if(valueToFind === prevState.valueToFind || !prevState.valueToFind) {
            taskService.clearTask();
            setCurrentPage(0);
            setTotalPages(Math.ceil(data.productsNumber / PAGE_SIZE));
            setDisplayedItemsFunc(tabToListObjects(data, activeTab));
          }
          return prevState;
        })
      }, 300);

    }
  }

  const moveToDefaultView = () => {
    if(isLoggedIn) {
      setActiveTab('BOOK_LIST');
      taskService.setTask('Miłego dzionka i smacznej kawusi! :-)');
    }
  }

  const fetchInitialData = async () => {
    taskService.setTask('Uruchamiam funkcję lambda...');
    try {
      setInitLoading(true);
      let localUserLists = synchronizationService.getLocalUserLists();
      if(localUserLists) {
        setInitAllUserLists(localUserLists)
        taskService.setTask('Aktualizuję dane w tle...', true);
      }
      let syncInfo = synchronizationService.getCurrentSyncInfo();
      let fetchedUserListsData = await getUserListInfo(syncInfo);
      let userListsData = fetchedUserListsData.allLists;
      synchronizationService.setCurrentListsAsSynchronized(userListsData)
      setInitAllUserLists(userListsData)
      setWaitingForSync(false)
    } catch (error) {
      taskService.setError(error, 'Błąd serwera! Nie udało się pobrać danych :(');
      setInitLoading(false);
    }
  };

  const setInitAllUserLists = async (userListsData) => {
    try {
      let savedShowTitle = localStorage.getItem('savedShowTitle');
      if(savedShowTitle) {
        setShowTitle(savedShowTitle === 'true');
      }
      userLists.loadLists(userListsData);
      const currentListId = activeListRef.current;
      if(currentListId !== -1) {
        const listsForTab = getListsForTab(userListsData, activeTabRef.current);
        const listObject = currentListId
          ? userListsData.find(list => list.id === currentListId)
          : listsForTab[0] && userListsData.find(list => list.id === listsForTab[0].id);
        if(listObject) {
          setActiveList(listObject.id);
          setCurrentListName(listObject.name)
          setDisplayedItems(getAllListItems(listObject));
          setTotalPages(Math.ceil(getAllListItems(listObject).length / PAGE_SIZE));
        } else {
          setActiveList(-1);
        }
      }
      setInitLoading(false);
      taskService.clearTask();
      if(!toolbarRef.current) {
        await new Promise(r => setTimeout(r, 200));
      }
      toolbarRef.current.restartSorting(activeTabRef.current);
      toolbarRef.current.clearSearchInput();
    } catch (error) {
      console.log(error)
      taskService.setTask('Nie udało się wyświetlić danych :(');
      setInitLoading(false);
    }
  }

  const itemsOfTabList = (listId) => findListById(listId)?.allItems ?? [];

  const addItemToList = (item, listId) => {
    const list = findListById(listId);
    userLists.addItem(listId, item);
    if(listId === activeList) {
      setDisplayedItems([...itemsOfTabList(listId), item]);
    }
    taskService.setTask('Dodałeś "' + displayTitle(item) + '" do listy "' + list.name + '"');
  }

  const updateItemInLists = (item) => {
    userLists.updateItem(item);
    const activeItems = itemsOfTabList(activeList);
    if(activeItems.some(element => element.id === item.id)) {
      setDisplayedItems(activeItems.map(element => (element.id === item.id ? item : element)));
    }
    setActiveItem(current => (current && current.id === item.id ? item : current));
  }

  const findListById = (listId) => {
    return tabLists.find(list => list.id === listId)
  }

  const removeItemFromList = (item, listId) => {
    const list = findListById(listId);
    userLists.removeItem(listId, item.id);
    if(listId === activeList) {
      setDisplayedItems(itemsOfTabList(listId).filter(listItem => listItem.id !== item.id));
    }
    taskService.setTask('Usunąłeś "' + displayTitle(item) + '" z listy "' + list.name + '"');
  }

  const addNewList = (list) => {
    userLists.createList(list);
  }

  const removeList = (listId) => {
    const listName = findListById(listId).name;
    userLists.removeList(listId);
    const remaining = tabLists.filter(list => list.id !== listId);
    handleListChange(remaining[0].id, remaining);
    taskService.setTask('Usunąłeś listę "' + listName + '"');
  }

  const renameList = (listId, newListName) => {
    userLists.renameList(listId, newListName);
  }

  const refreshListsInApp = async () => {
    taskService.setTask('Odświeżam listy w aplikacji...', true);
    synchronizationService.clearLocalData();
    try {
      let fetchedUserListsData = await getUserListInfo(synchronizationService.getCurrentSyncInfo());
      let userListsData = fetchedUserListsData.allLists;
      synchronizationService.setCurrentListsAsSynchronized(userListsData)
      setInitAllUserLists(userListsData)
    } catch (error) {
      taskService.setError(error, 'Nie udało się odświeżyć list :(');
    }
  }

  return (
    <div className="app">
      <div className='top-menu'>
        {!isDesktop() && isLoggedIn &&
          <div>
            <AiOutlineMenu className='lists-menu' onClick={() => setIsMobileSideBarOpen(currentValue => !currentValue)} />
            <Modal isOpen={isMobileSideBarOpen} onRequestClose={() => setIsMobileSideBarOpen(false)} className="mobile-left-panel" overlayClassName="add-item-dialog-overlay">
              <Sidebar lists={tabLists} activeList={activeList} onListChange={handleListChange} activeApi={activeTab} addNewList={addNewList} renameList={renameList} taskService={taskService} removeListInApp={removeList}  waitingForSync={waitingForSync}/>
            </Modal>
         </div>
         }
        <div className='logo-placement' onClick={moveToDefaultView}>
          {isDesktop() && <img className='logo' src='logo.png' alt="Logo" />}
          {!isDesktop() && !taskService.getLoading() && <img className='logo' src='logo.png' alt="Logo" />}
          {!isDesktop() && taskService.getLoading() &&
              <div className={'small-loader-visible'}>
                <RingLoader color={'#69c5e9'} size={20} />
              </div>
          }
          {isDesktop() ? 'My Multimedia Manager' : currentListName}
        </div>
        {isDesktop() && <TaskServiceDisplay loading={taskService.getLoading()} task={taskService.getTask()} />}
        <div className='user-menu'>
          {isLoggedIn && <RegularButton icon={<MdBrowserUpdated />} extraStyle={'icon-only'} onClick={refreshListsInApp} />}
          <div>
            <CgProfile className='icon-user-menu'/>
            {isDesktop() ? username : ''}
          </div>
        </div>
      </div>
      {(!isLoggedIn) && <Login onLogIn={logIn} onRegister={register} />}
      {(isLoggedIn) && (
      <div className="container">
        <InitLoader loading={initLoading} />
        {isDesktop() &&
          <Sidebar lists={tabLists} activeList={activeList} onListChange={handleListChange} activeApi={activeTab} addNewList={addNewList} renameList={renameList} taskService={taskService} removeListInApp={removeList} waitingForSync={waitingForSync} />
        }
        <div className='content-with-menu'>
          <div className="tab-menu-container">
            <TabMenu activeTab={activeTab} onTabChange={setActiveTab} />
          </div>
          <div className='content-with-toolbar'>
            <Toolbar 
            ref={toolbarRef}
            handleRecentlyDone={recentlyDoneHandler}
            handleAddItem={() => setIsDialogOpen(true)}
            handleSortChange={setSortKey}
            handleSortDirectionChange={setSortDirection}
            handleSearchInputChange={handleInputSearch}
            switchShowTitle={setShowTitle}
            activeTab={activeTab}
            waitingForSync={waitingForSync}
            />
            <AddItemDialog isOpen={isDialogOpen} onClose={() => setIsDialogOpen(false)} lists={tabLists} activeApi={tabToApi(activeTab)} addItemToListId={addItemToList} taskService={taskService} />
            <Content items={displayedItems} activeItem={activeItem} onItemChange={handleItemChange} showTitle={showTitle} />
            <Paginator totalPages={totalPages} currentPage={currentPage} onPageChange={handlePageChange} />
          </div>
        </div>
        {(activeItem && mediaTypeOfItem(activeItem)?.listType === activeTab) && (<DetailedWindow item={activeItem} tabLists={tabLists} updateItem={updateItemInLists} addItemToListId={addItemToList} removeItemFromListId={removeItemFromList} taskService={taskService} closeDetails={() => setActiveItem(undefined)} />)}
      </div>
      )}
    </div>
  );
};

export default App;
