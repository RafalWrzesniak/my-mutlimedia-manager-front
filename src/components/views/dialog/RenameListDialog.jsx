import { useRef, useState } from 'react';
import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import { renameListOnServer } from '../../api/MultimediaManagerApi';
import RegularButton from '../../basic/RegularButton';
import { tabToApi } from '../../utils/Utils';
import { useTaskActions } from '../../../state/TaskStatusContext';

const RenameListForm = ({ inputRef, onClose, activeApi, activeList, renameList, currentName }) => {
  const taskService = useTaskActions();
  const [newListName, setNewListName] = useState(currentName ?? '');
  const name = newListName.trim();
  const isNameValid = name !== '' && name !== currentName;

  const onChangeName = (event) => {
    event.preventDefault();
    if(!isNameValid) {
      return;
    }
    const oldName = currentName;
    const listId = activeList;
    renameListOnServer(name, listId, tabToApi(activeApi))
      .then(() => {
        renameList(listId, name);
        taskService.setTask(`Zmieniłeś nazwę listy z '${oldName}' na '${name}'`);
      })
      .catch(error => taskService.setError(error, `Nie udało się zmienić nazwy listy z '${oldName}' na '${name}'`));
    onClose();
  };

  return (
    <form onSubmit={onChangeName}>
      <label>
        Nowa nazwa:
        <div className="select-container">
          <input ref={inputRef} maxLength={25} type="text" value={newListName} onChange={(event) => setNewListName(event.target.value)} />
        </div>
      </label>
      <div className="horizontal-container-right">
        <RegularButton text='Zmień' type='submit' extraStyle='small' disabled={!isNameValid} />
        <RegularButton text='Anuluj' onClick={onClose} extraStyle='small' />
      </div>
    </form>
  );
};

const RenameListDialog = ({ isOpen, onClose, activeApi, activeList, renameList, position, currentName }) => {
  const inputRef = useRef(null);

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} onAfterOpen={() => { inputRef.current?.focus(); inputRef.current?.select(); }} contentLabel="Zmień nazwę listy" className="add-item-dialog-content" overlayClassName="add-item-dialog-overlay" style={position} >
      <h2>Zmień nazwę listy</h2>
      <RenameListForm inputRef={inputRef} onClose={onClose} activeApi={activeApi} activeList={activeList} renameList={renameList} currentName={currentName} />
    </Modal>
  );
};

export default RenameListDialog;
