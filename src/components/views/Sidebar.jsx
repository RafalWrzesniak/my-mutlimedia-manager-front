import { useRef, useState } from 'react';
import { MdPlaylistRemove, MdPlaylistAdd, MdDriveFileRenameOutline, MdClose } from "react-icons/md";
import '../../css/sidebar.css';
import AddListDialog from './dialog/AddListDialog';
import RenameListDialog from './dialog/RenameListDialog';
import ConfirmationDialog from './dialog/ConfirmationDialog';
import RegularButton from '../basic/RegularButton';
import { removeListFromUser } from '../api/MultimediaManagerApi';
import { tabToApi } from '../utils/Utils';
import { useTaskActions } from '../../state/TaskStatusContext';
import { useIsDesktop } from '../../state/useMediaQuery';
import { dialogPositionAt } from './dialog/dialogPosition';
import { mediaTypeOf } from '../../config/mediaTypes';

// `onClose` is given only in the phone panel: it adds a close button and the name of the tab to the header.
const Sidebar = ({ lists, activeList, onListChange, activeApi, addNewList, renameList, removeListInApp, waitingForSync, onClose }) => {
  const taskService = useTaskActions();
  
  const [isAddListDialogOpen, setIsAddListDialogOpen] = useState(false);
  const [isRenameListDialogOpen, setIsRenameListDialogOpen] = useState(false);
  const [isDeleteListDialogOpen, setIsDeleteListDialogOpen] = useState(false);
  const [bottomRightOfActiveList, setBottomRightOfActiveList] = useState()
  const [addListDialogPosition, setAddListDialogPosition] = useState();
  const listsRef = useRef(null);
  const isDesktop = useIsDesktop();

  const handleListChange = (event, list) => {
    const divRect = event.currentTarget.closest('li').getBoundingClientRect();
    const x = divRect.right;
    const y = divRect.bottom;
    setBottomRightOfActiveList(dialogPositionAt(x, y))
    onListChange(list.id);
  };

  // On desktop the dialog hangs from the bottom right corner of the first list; on a phone the CSS places it.
  const openAddListDialog = () => {
    const firstList = listsRef.current?.querySelector('li') ?? listsRef.current;
    const rect = firstList?.getBoundingClientRect();
    setAddListDialogPosition(isDesktop && rect ? dialogPositionAt(rect.right, rect.bottom) : undefined);
    setIsAddListDialogOpen(true);
  };

  const removeList = () => {
    const list = getCurrentList();
    taskService.setTask(`Usuwam listę "${list.name}"`, true);
    removeListFromUser(list.id, tabToApi(activeApi))
      .then(() => removeListInApp(list.id))
      .catch(error => taskService.setError(error, `Nie udało się usunąć listy "${list.name}"`));
  }

  const getCurrentList = () => {
    return lists.filter(list => list.id === activeList)[0]
  }

  return (
    <div className="sidebar">
      <div>
        <div className="sidebar-header">
          <span className="sidebar-title"><h2>Moje listy</h2></span>
          {onClose && (
            <button type="button" className="sidebar-close unstyled-button" aria-label="Zamknij listy" onClick={onClose}>
              <MdClose aria-hidden="true" />
            </button>
          )}
        </div>
        {onClose && <div className="sidebar-subtitle">{mediaTypeOf(activeApi)?.label}</div>}
        <hr className="divider" />
        <ul ref={listsRef}>
          {lists.map((list) => (
            <li
              key={list.id}
              className={list.id === activeList ? 'active' : ''}>
              <button
                type="button"
                aria-current={list.id === activeList ? 'true' : undefined}
                aria-label={list.items.length ? `${list.name} (${list.items.length})` : undefined}
                onClick={(event) => handleListChange(event, list)}>
                <span className="list-name">{list.name}</span>
                {list.items.length > 0 && <span className="list-count">{list.items.length}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="sidebar-menu">
        <RegularButton text='Dodaj' icon={<MdPlaylistAdd/>} onClick={openAddListDialog} extraStyle='small' disabled={waitingForSync} />
        <AddListDialog isOpen={isAddListDialogOpen} onClose={() => setIsAddListDialogOpen(false)} position={addListDialogPosition} activeApi={activeApi} addNewList={addNewList} />
        <RegularButton text='Edytuj' icon={<MdDriveFileRenameOutline/>} onClick={() => setIsRenameListDialogOpen(true)} extraStyle='small' disabled={waitingForSync} />
        <RenameListDialog isOpen={isRenameListDialogOpen} onClose={() => setIsRenameListDialogOpen(false)} activeApi={activeApi} activeList={activeList} renameList={renameList} position={isDesktop ? bottomRightOfActiveList : undefined} currentName={getCurrentList() && getCurrentList().name} />
        {/* An "all" list cannot be deleted, so the action is not shown for it at all. */}
        {!getCurrentList()?.isAllList && (
          <RegularButton text='Usuń' icon={<MdPlaylistRemove/>} onClick={() => setIsDeleteListDialogOpen(true)} extraStyle='small' danger disabled={waitingForSync} />
        )}
        <ConfirmationDialog isOpen={isDeleteListDialogOpen} onClose={() => setIsDeleteListDialogOpen(false)} onUserConfirm={removeList} secondaryText="Tego nie da się cofnąć." dialogTitle={`Usunąć listę „${getCurrentList()?.name}”?`} confirmText="Usuń" position={isDesktop ? bottomRightOfActiveList : undefined} />
      </div>
    </div>
  );
};

  export default Sidebar;