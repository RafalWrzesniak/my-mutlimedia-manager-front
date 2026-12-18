import { useState, useEffect } from 'react';
import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import { renameListOnServer } from '../../api/MultimediaManagerApi';
import RegularButton from '../../basic/RegularButton';
import { tabToApi } from '../../utils/Utils';
import { useTaskActions } from '../../../state/TaskStatusContext';

const RenameListDialog = ({ isOpen, onClose, activeApi, activeList, renameList, position, currentName }) => {
  const taskService = useTaskActions();

  const [newListName, setNewListName] = useState('');

  const handleInputChange = (event) => {
    setNewListName(event.target.value);
  };

  const isNameValid = newListName && newListName.trim() && newListName !== currentName;

  const onChangeName = (event) => {
    event.preventDefault();
    if(!isNameValid) {
      return;
    }
    const oldName = currentName;
    const name = newListName;
    const listId = activeList;
    renameListOnServer(name, listId, tabToApi(activeApi))
      .then(() => {
        renameList(listId, name);
        taskService.setTask(`Zmieniłeś nazwę listy z '${oldName}' na '${name}'`);
      })
      .catch(error => taskService.setError(error, `Nie udało się zmienić nazwy listy z '${oldName}' na '${name}'`));
    setNewListName('');
    onClose();
  };

  useEffect(() => {
    setNewListName(currentName)
  }, [currentName]);

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} className="add-item-dialog-content" overlayClassName="add-item-dialog-overlay" style={position} >
      <h2>Zmień nazwę listy</h2>
      <form onSubmit={onChangeName}>
        <label>
          Nowa nazwa:
          <div className="select-container">
            <input autoFocus={true} maxLength={25} type="text" value={newListName} onChange={handleInputChange} />
          </div>
        </label>
        <div className="horizontal-container-right">
          <RegularButton text='Zmień' type='submit' extraStyle='small' disabled={!isNameValid} />
          <RegularButton text='Anuluj' onClick={onClose} extraStyle='small' />
        </div>
      </form>
    </Modal>
  );
};

export default RenameListDialog;
