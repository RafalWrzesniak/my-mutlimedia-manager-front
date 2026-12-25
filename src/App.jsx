import { lazy, Suspense, useState } from 'react';
import { useAuth } from './auth/useAuth';
import { useUserLists } from './state/useUserLists';
import { pageSizeFor, useListView } from './state/useListView';
import { useGridColumns } from './state/useGridColumns';
import Toolbar from './components/views/Toolbar';
import Sidebar from './components/views/Sidebar';
import TabMenu from './components/views/TabMenu';
import Content from './components/views/Content';
import Paginator from './components/views/Paginator';
import { getUserListInfo } from './components/api/MultimediaManagerApi';
import { tabToApi } from './components/utils/Utils';
import { useHasListDrawer, useIsDesktop } from './state/useMediaQuery';
import { useCloseOnBack } from './state/useCloseOnBack';
import { COLORS } from './config/colors';
import InitLoader from './components/utils/InitLoader';
import TaskServiceDisplay from './components/utils/TaskServiceDisplay';
import { useTaskActions, useTaskStatus } from './state/TaskStatusContext';
import SynchronizationService from './components/utils/SynchronizationService';
import AddItemDialog from './components/views/dialog/AddItemDialog';
import { dialogPositionAt } from './components/views/dialog/dialogPosition';
import ReactModal from 'react-modal';
import Login from './components/credentials/Login';
import { CgProfile } from 'react-icons/cg';
import { AiOutlineMenu } from "react-icons/ai";
import Modal from 'react-modal';
import {RingLoader} from "react-spinners";
import { MdLogout, MdRefresh } from "react-icons/md";
import RegularButton from './components/basic/RegularButton';

const DetailedWindow = lazy(() => import('./components/views/detailed/DetailedWindow'));

ReactModal.setAppElement('#root');

const App = () => {
  const [activeItem, setActiveItem] = useState();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [addItemDialogPosition, setAddItemDialogPosition] = useState();
  const [isMobileSideBarOpen, setIsMobileSideBarOpen] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [waitingForSync, setWaitingForSync] = useState(true);
  const [showTitle, setShowTitle] = useState(() => localStorage.getItem('savedShowTitle') !== 'false');

  const isDesktop = useIsDesktop();
  const hasListDrawer = useHasListDrawer();
  const taskService = useTaskActions();
  const taskStatus = useTaskStatus();
  const synchronizationService = SynchronizationService();
  const userLists = useUserLists();
  // Pages hold whole rows of the grid, however many columns fit now.
  const [gridRef, gridColumns] = useGridColumns();
  const view = useListView(userLists.lists, {
    onLoading: (task) => taskService.setTask(task, true),
    onLoaded: () => taskService.clearTask(),
    onError: (error) => taskService.setError(error, 'Nie udało się pobrać danych :( Spróbuj odświeżyć stronę'),
  }, pageSizeFor(gridColumns));
  const { activeTab, tabLists, activeList } = view;

  const { isRestoring, isLoggedIn, username, logIn, logOut, register } = useAuth({
    onLoggedIn: (signedInUser) => fetchInitialData(signedInUser.id),
    onLoggedOut: () => {
      synchronizationService.clearUserData();
      userLists.loadLists([]);
      setActiveItem(undefined);
      setIsDialogOpen(false);
      setIsMobileSideBarOpen(false);
      setInitLoading(true);
      setWaitingForSync(true);
      taskService.setTask('Wylogowano');
    },
    onSessionExpired: () => {
      setActiveItem(undefined);
      taskService.setTask('Sesja wygasła, zaloguj się ponownie');
    },
  });

  const changeTab = (tab) => {
    view.selectTab(tab);
    setActiveItem(undefined);
  };

  const handleListChange = (listId) => {
    view.selectList(listId);
    setIsMobileSideBarOpen(false);
    if(!isDesktop) {
      setActiveItem(undefined);
    }
  };

  // On a phone the details cover the whole screen, so the back button (or gesture) closes them.
  useCloseOnBack(!isDesktop && activeItem?.type === activeTab, () => setActiveItem(undefined));

  const handleItemChange = (item) => {
    if(!activeItem || item.id !== activeItem.id) {
      setActiveItem(item)
    } else {
      setActiveItem(undefined) 
    }    
  };

  // On desktop the dialog hangs from the bottom right corner of the "Dodaj" button; on a phone the CSS places it.
  const openAddItemDialog = (event) => {
    const button = event.currentTarget.getBoundingClientRect();
    setAddItemDialogPosition(isDesktop ? dialogPositionAt(button.right, button.bottom) : undefined);
    setIsDialogOpen(true);
  };

  const changeShowTitle = (value) => {
    setShowTitle(value);
    localStorage.setItem('savedShowTitle', value);
  };

  const moveToDefaultView = () => {
    if(isLoggedIn) {
      changeTab('BOOK_LIST');
      taskService.setTask('Miłego dzionka i smacznej kawusi! :-)');
    }
  }

  const fetchInitialData = async (userId) => {
    taskService.setTask('Uruchamiam aplikacje...');
    try {
      setInitLoading(true);
      if (synchronizationService.claimLocalDataFor(userId)) {
        userLists.loadLists([]);
        setActiveItem(undefined);
      }
      let localUserLists = synchronizationService.getLocalUserLists();
      if(localUserLists) {
        showLoadedLists(localUserLists)
        taskService.setTask('Aktualizuję dane w tle...', true);
      }
      let syncInfo = synchronizationService.getCurrentSyncInfo();
      let fetchedUserListsData = await getUserListInfo(syncInfo);
      let userListsData = fetchedUserListsData.allLists;
      synchronizationService.setCurrentListsAsSynchronized(userListsData)
      showLoadedLists(userListsData)
      setWaitingForSync(false)
    } catch (error) {
      taskService.setError(error, 'Błąd serwera! Nie udało się pobrać danych :(');
      setInitLoading(false);
    }
  };

  const showLoadedLists = (userListsData) => {
    userLists.loadLists(userListsData);
    setInitLoading(false);
    taskService.clearTask();
  }

  const addItemToList = (item, listId) => {
    const list = findListById(listId);
    userLists.addItem(listId, item);
    taskService.setTask('Dodałeś "' + item.displayTitle + '" do listy "' + list.name + '"');
  }

  const updateItemInLists = (item) => {
    userLists.updateItem(item);
    setActiveItem(current => (current && current.id === item.id ? item : current));
  }

  const findListById = (listId) => {
    return tabLists.find(list => list.id === listId)
  }

  const removeItemFromList = (item, listId) => {
    const list = findListById(listId);
    userLists.removeItem(listId, item.id);
    taskService.setTask('Usunąłeś "' + item.displayTitle + '" z listy "' + list.name + '"');
  }

  const addNewList = (list) => {
    userLists.createList(list);
  }

  const removeList = (listId) => {
    const listName = findListById(listId).name;
    userLists.removeList(listId);
    handleListChange(undefined);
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
      showLoadedLists(userListsData)
    } catch (error) {
      taskService.setError(error, 'Nie udało się odświeżyć list :(');
    }
  }

  const sidebarListId = view.recentlyDone ? undefined : activeList?.id;

  return (
    <div className="app">
      <div className='top-menu'>
        {hasListDrawer && isLoggedIn &&
          <div>
            <button type='button' className='lists-menu unstyled-button' aria-label='Moje listy' aria-expanded={isMobileSideBarOpen} onClick={() => setIsMobileSideBarOpen(currentValue => !currentValue)}>
              <AiOutlineMenu aria-hidden='true' />
            </button>
            <Modal isOpen={isMobileSideBarOpen} onRequestClose={() => setIsMobileSideBarOpen(false)} contentLabel='Moje listy' className="mobile-left-panel" overlayClassName="mobile-left-panel-overlay">
              <Sidebar lists={tabLists} activeList={sidebarListId} onListChange={handleListChange} activeApi={activeTab} addNewList={addNewList} renameList={renameList} removeListInApp={removeList}  waitingForSync={waitingForSync} onClose={() => setIsMobileSideBarOpen(false)}/>
            </Modal>
         </div>
         }
        <button type='button' className='logo-placement unstyled-button' onClick={moveToDefaultView}>
          {isDesktop && <img className='logo' src='logo.png' alt="Logo" />}
          {!isDesktop && !taskStatus.loading && <img className='logo' src='logo.png' alt="Logo" />}
          {!isDesktop && taskStatus.loading &&
              <div className={'small-loader-visible'}>
                <RingLoader color={COLORS.accent} size={20} />
              </div>
          }
          {isDesktop ? 'My Multimedia Manager' : activeList && <span className='logo-text'>{activeList.name}</span>}
        </button>
        {isDesktop && <TaskServiceDisplay loading={taskStatus.loading} task={taskStatus.task} />}
        <div className='user-menu'>
          {isLoggedIn && (
            <div className='user-name'>
              {isDesktop && <CgProfile className='icon-user-menu' aria-hidden='true'/>}
              {isDesktop ? username : ''}
            </div>
          )}
          {isLoggedIn && <RegularButton label='Odśwież listy' icon={<MdRefresh />} extraStyle={'icon-only'} onClick={refreshListsInApp} />}
          {isLoggedIn && <RegularButton label='Wyloguj' icon={<MdLogout />} extraStyle={'icon-only'} onClick={logOut} />}
        </div>
      </div>
      {!isLoggedIn && !isRestoring && <Login onLogIn={logIn} onRegister={register} />}
      {(isLoggedIn) && (
      <div className="container">
        <InitLoader loading={initLoading} />
        {!hasListDrawer &&
          <Sidebar lists={tabLists} activeList={sidebarListId} onListChange={handleListChange} activeApi={activeTab} addNewList={addNewList} renameList={renameList} removeListInApp={removeList} waitingForSync={waitingForSync} />
        }
        <div className='content-with-menu'>
          <div className="tab-menu-container">
            <TabMenu activeTab={activeTab} onTabChange={changeTab} />
          </div>
          <div className='content-with-toolbar'>
            <Toolbar
              activeTab={activeTab}
              sort={view.sort}
              search={view.search}
              recentlyDone={view.recentlyDone}
              showTitle={showTitle}
              waitingForSync={waitingForSync}
              onAddItem={openAddItemDialog}
              onRecentlyDoneToggle={view.toggleRecentlyDone}
              onSortKeyChange={view.setSortKey}
              onSortDirectionToggle={view.toggleSortDirection}
              onSearchChange={view.setSearch}
              onShowTitleChange={changeShowTitle}
            />
            <AddItemDialog isOpen={isDialogOpen} onClose={() => setIsDialogOpen(false)} position={addItemDialogPosition} lists={tabLists} activeApi={tabToApi(activeTab)} addItemToListId={addItemToList} />
            <Content gridRef={gridRef} items={view.items} activeItem={activeItem} onItemChange={handleItemChange} showTitle={showTitle} />
            <Paginator totalPages={view.totalPages} currentPage={view.page} onPageChange={view.setPage} />
          </div>
        </div>
        {(activeItem?.type === activeTab) && (
          <Suspense fallback={null}>
            <DetailedWindow item={activeItem} tabLists={tabLists} updateItem={updateItemInLists} addItemToListId={addItemToList} removeItemFromListId={removeItemFromList} closeDetails={() => setActiveItem(undefined)} />
          </Suspense>
        )}
      </div>
      )}
    </div>
  );
};

export default App;
