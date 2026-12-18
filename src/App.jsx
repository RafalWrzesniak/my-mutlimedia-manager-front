import { useState } from 'react';
import { useAuth } from './auth/useAuth';
import { useUserLists } from './state/useUserLists';
import { useListView } from './state/useListView';
import Toolbar from './components/views/Toolbar';
import Sidebar from './components/views/Sidebar';
import TabMenu from './components/views/TabMenu';
import Content from './components/views/Content';
import Paginator from './components/views/Paginator';
import { getUserListInfo } from './components/api/MultimediaManagerApi';
import { tabToApi, displayTitle, isDesktop } from './components/utils/Utils';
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

const App = () => {
  const [activeItem, setActiveItem] = useState();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMobileSideBarOpen, setIsMobileSideBarOpen] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [waitingForSync, setWaitingForSync] = useState(true);
  const [showTitle, setShowTitle] = useState(() => localStorage.getItem('savedShowTitle') === 'true');

  const taskService = TaskService();
  const synchronizationService = SynchronizationService();
  const userLists = useUserLists();
  const view = useListView(userLists.lists, {
    onLoading: (task) => taskService.setTask(task, true),
    onLoaded: () => taskService.clearTask(),
    onError: (error) => taskService.setError(error, 'Nie udało się pobrać danych :( Spróbuj odświeżyć stronę'),
  });
  const { activeTab, tabLists, activeList } = view;

  const { isLoggedIn, username, logIn, register } = useAuth({
    taskService,
    onLoggedIn: () => fetchInitialData(),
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

  const fetchInitialData = async () => {
    taskService.setTask('Uruchamiam funkcję lambda...');
    try {
      setInitLoading(true);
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
    taskService.setTask('Dodałeś "' + displayTitle(item) + '" do listy "' + list.name + '"');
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
    taskService.setTask('Usunąłeś "' + displayTitle(item) + '" z listy "' + list.name + '"');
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
        {!isDesktop() && isLoggedIn &&
          <div>
            <AiOutlineMenu className='lists-menu' onClick={() => setIsMobileSideBarOpen(currentValue => !currentValue)} />
            <Modal isOpen={isMobileSideBarOpen} onRequestClose={() => setIsMobileSideBarOpen(false)} className="mobile-left-panel" overlayClassName="add-item-dialog-overlay">
              <Sidebar lists={tabLists} activeList={sidebarListId} onListChange={handleListChange} activeApi={activeTab} addNewList={addNewList} renameList={renameList} taskService={taskService} removeListInApp={removeList}  waitingForSync={waitingForSync}/>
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
          {isDesktop() ? 'My Multimedia Manager' : activeList?.name}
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
          <Sidebar lists={tabLists} activeList={sidebarListId} onListChange={handleListChange} activeApi={activeTab} addNewList={addNewList} renameList={renameList} taskService={taskService} removeListInApp={removeList} waitingForSync={waitingForSync} />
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
              onAddItem={() => setIsDialogOpen(true)}
              onRecentlyDoneToggle={view.toggleRecentlyDone}
              onSortKeyChange={view.setSortKey}
              onSortDirectionToggle={view.toggleSortDirection}
              onSearchChange={view.setSearch}
              onShowTitleChange={changeShowTitle}
            />
            <AddItemDialog isOpen={isDialogOpen} onClose={() => setIsDialogOpen(false)} lists={tabLists} activeApi={tabToApi(activeTab)} addItemToListId={addItemToList} taskService={taskService} />
            <Content items={view.items} activeItem={activeItem} onItemChange={handleItemChange} showTitle={showTitle} />
            <Paginator totalPages={view.totalPages} currentPage={view.page} onPageChange={view.setPage} />
          </div>
        </div>
        {(activeItem && mediaTypeOfItem(activeItem)?.listType === activeTab) && (<DetailedWindow item={activeItem} tabLists={tabLists} updateItem={updateItemInLists} addItemToListId={addItemToList} removeItemFromListId={removeItemFromList} taskService={taskService} closeDetails={() => setActiveItem(undefined)} />)}
      </div>
      )}
    </div>
  );
};

export default App;
