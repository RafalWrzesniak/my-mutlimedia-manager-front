import { useState } from 'react';
import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import { createNewList } from '../../api/MultimediaManagerApi';
import RegularButton from '../../basic/RegularButton';
import { tabToApi } from '../../utils/Utils';
import { useTaskActions } from '../../../state/TaskStatusContext';

const AddListDialog = ({ isOpen, onClose, activeApi, addNewList }) => {
  const taskService = useTaskActions();

  const [inputListName, setInputListName] = useState('');

  const handleInputChange = (event) => {
    setInputListName(event.target.value);
  };

  const onAddItem = (event) => {
    event.preventDefault();
    if(!inputListName.trim()) {
      return;
    }
    taskService.setTask('Dodaję nową listę "'+inputListName+'"', true)
    const listName = inputListName;
    createNewList(listName, tabToApi(activeApi))
      .then(list => {
        addNewList(list);
        taskService.setTask(`Utworzono nową listę "${listName}"`);
      })
      .catch(error => taskService.setError(error, `Nie udało się utworzyć listy "${listName}"`));
    setInputListName('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} className="add-item-dialog-content" overlayClassName="add-item-dialog-overlay">
      <h2>Dodaj nową listę</h2>
      <form onSubmit={onAddItem}>
        <label>
          Nazwa listy:
          <div className="select-container">
            <input autoFocus={true} maxLength={25} type="text" value={inputListName} onChange={handleInputChange} />
          </div>
        </label>
        <div className="horizontal-container-right">
          <RegularButton text='Dodaj' type='submit' extraStyle='small' disabled={!inputListName.trim()} />
          <RegularButton text='Anuluj' onClick={onClose} extraStyle='small' />
        </div>
      </form>
    </Modal>
  );
};

export default AddListDialog;
