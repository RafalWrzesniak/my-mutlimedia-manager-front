import { useState } from 'react';
import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import { createItemFromUrl } from '../../api/MultimediaManagerApi';
import RegularButton from '../../basic/RegularButton';
import { mediaTypeByApi, mediaTypeOfItem } from '../../../config/mediaTypes';
import { displayTitle } from '../../utils/Utils';
import { useTaskActions } from '../../../state/TaskStatusContext';

const AddItemDialog = ({ isOpen, onClose, lists, activeApi, addItemToListId }) => {
  const taskService = useTaskActions();

  const mediaType = mediaTypeByApi(activeApi);
  const variant = mediaType?.variant;

  const [inputUrl, setInputUrl] = useState('');
  const [platformOrVersion, setPlatformOrVersion] = useState('');
  const [selectedList, setSelectedList] = useState('');

  const handleInputChange = (event) => {
    setInputUrl(event.target.value);
  };

  const handleListChange = (event) => {
    setSelectedList(event.target.value);
  };

  const handlePlatformOrVersionChange = (event) => {
    setPlatformOrVersion(event.target.value);
  };

  const findAllContentList = (listType) => lists.find(list => list.listType === listType && list.allContentList);

  const addItemToLists = (item) => {
    if(selectedList) {
      addItemToListId(item, selectedList)
    }
    const itemType = mediaTypeOfItem(item);
    const allContentList = itemType && findAllContentList(itemType.listType);
    if(allContentList) {
      addItemToListId(item, allContentList.id)
    }
  };

  const onAddItem = (event) => {
    event.preventDefault();
    if(!inputUrl.trim()) {
      return;
    }
    if(mediaType) {
      const { names } = mediaType;
      taskService.setTask(`Dodaję ${names.adding} z linku: ${inputUrl}`, true);
      const chosenVariant = platformOrVersion;
      createItemFromUrl(activeApi, inputUrl, selectedList, chosenVariant)
        .then(item => onSuccessAddItem(variant && chosenVariant ? { ...item, [variant.itemField]: chosenVariant } : item))
        .catch(error => taskService.setError(error, `Nie udało utworzyć się ${names.failed} z podanego linku :(`));
    }
    setInputUrl('');
    setSelectedList('');
    onClose();
  };

  const onSuccessAddItem = (item) => {
    addItemToLists(item);
    taskService.setTask(`"${displayTitle(item)}" dodane do aplikacji`);
  }

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} className="add-item-dialog-content" overlayClassName="add-item-dialog-overlay">
      <h2>Dodaj nowy element</h2>
      <form onSubmit={onAddItem}>
        <label>
          URL:
          <div className="select-container">
            <input autoFocus={true} maxLength={150} type="text" value={inputUrl} onChange={handleInputChange} placeholder={mediaType ? mediaType.urlPlaceholder : 'Url dodawanego obiektu'} />
          </div>
        </label>
        <label>
          Dodaj do listy:
          <div className="select-container">
            <select className="select-dropdown" value={selectedList} onChange={handleListChange}>
              <option value="" className="select-option">-</option>
              {lists.map((list) => (
                <option 
                  key={list.id} 
                  value={list.id} 
                  disabled={list.allContentList}
                  className="select-option">
                  {list.name}
                </option>
              ))}
            </select>
          </div>
        </label>
        {variant && (
          <label>
          {variant.chooseLabel}
          <div className="select-container">
            <select className="select-dropdown" value={platformOrVersion} onChange={handlePlatformOrVersionChange}>
              <option value="" className="select-option">-</option>
              {variant.options.map((option) => (
                <option 
                  key={option.value}
                  value={option.value}
                  className="select-option">
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </label>
        )}
        <div className="horizontal-container-right">
          <RegularButton text='Dodaj' type='submit' extraStyle='small' disabled={!inputUrl.trim()} />
          <RegularButton text='Anuluj' onClick={onClose} extraStyle='small' />
        </div>
      </form>
    </Modal>
  );
};

export default AddItemDialog;
