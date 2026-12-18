import { useRef, useState } from 'react';
import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import { createNewList } from '../../api/MultimediaManagerApi';
import RegularButton from '../../basic/RegularButton';
import { tabToApi } from '../../utils/Utils';
import { useTaskActions } from '../../../state/TaskStatusContext';

const AddListForm = ({ inputRef, onClose, activeApi, addNewList }) => {
  const taskService = useTaskActions();
  const [inputListName, setInputListName] = useState('');
  const listName = inputListName.trim();

  const onAddList = (event) => {
    event.preventDefault();
    if(!listName) {
      return;
    }
    taskService.setTask(`Dodaję nową listę "${listName}"`, true);
    createNewList(listName, tabToApi(activeApi))
      .then(list => {
        addNewList(list);
        taskService.setTask(`Utworzono nową listę "${listName}"`);
      })
      .catch(error => taskService.setError(error, `Nie udało się utworzyć listy "${listName}"`));
    onClose();
  };

  return (
    <form onSubmit={onAddList}>
      <label>
        Nazwa listy:
        <div className="select-container">
          <input ref={inputRef} maxLength={25} type="text" value={inputListName} onChange={(event) => setInputListName(event.target.value)} />
        </div>
      </label>
      <div className="horizontal-container-right">
        <RegularButton text='Dodaj' type='submit' extraStyle='small' disabled={!listName} />
        <RegularButton text='Anuluj' onClick={onClose} extraStyle='small' />
      </div>
    </form>
  );
};

const AddListDialog = ({ isOpen, onClose, position, activeApi, addNewList }) => {
  const inputRef = useRef(null);

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} onAfterOpen={() => inputRef.current?.focus()} contentLabel="Dodaj nową listę" className="add-item-dialog-content" overlayClassName="add-item-dialog-overlay" style={position}>
      <h2>Dodaj nową listę</h2>
      <AddListForm inputRef={inputRef} onClose={onClose} activeApi={activeApi} addNewList={addNewList} />
    </Modal>
  );
};

export default AddListDialog;
