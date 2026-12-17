import { useState } from 'react';
import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import { createItemFromUrl } from '../../api/MultimediaManagerApi';
import RegularButton from '../../basic/RegularButton';
import { displayTitle, isBook, isGame, isMovie } from '../../utils/Utils';

const PRODUCT_NAMES = {
  book: { adding: 'książkę', failed: 'książki' },
  game: { adding: 'grę', failed: 'gry' },
  movie: { adding: 'film', failed: 'filmu' },
};

const AddItemDialog = ({ isOpen, onClose, lists, activeApi, addItemToListId, taskService }) => {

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
    let allContentList;
    if(isBook(item)) {
      allContentList = findAllContentList('BOOK_LIST');
    } else if(isGame(item)) {
      allContentList = findAllContentList('GAME_LIST');
    } else if(isMovie(item)) {
      allContentList = findAllContentList('MOVIE_LIST');
    }
    if(allContentList) {
      addItemToListId(item, allContentList.id)
    }
  };

  const onAddItem = (event) => {
    event.preventDefault();
    if(!inputUrl.trim()) {
      return;
    }
    const names = PRODUCT_NAMES[activeApi];
    if(names) {
      taskService.setTask(`Dodaję ${names.adding} z linku: ${inputUrl}`, true);
      createItemFromUrl(activeApi, inputUrl, selectedList, platformOrVersion)
        .then(onSuccessAddItem)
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

  const getPlaceHolder = () => {
    if(activeApi === 'book') {
      return 'https://lubimyczytac.pl/ksiazka/...'
    } else if(activeApi === 'game') {
      return 'https://www.gry-online.pl/gry/...'
    } else if(activeApi === 'movie') {
      return 'https://www.filmweb.pl/film/...'
    }
    return 'Url dodawanego obiektu';
  }

  const choosePlatformOrVersion = (activeTab) => {
    const fieldsForTab = {
      'book': [
        { value: 'Paper', label: 'Papier' },
        { value: 'Digital', label: 'E-book' }
      ],
      'game': [
        { value: 'PS5', label: 'PS5' },
        { value: 'PC', label: 'PC' }
      ]
    }
    return fieldsForTab[activeTab];
  };

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} className="add-item-dialog-content" overlayClassName="add-item-dialog-overlay">
      <h2>Dodaj nowy element</h2>
      <form onSubmit={onAddItem}>
        <label>
          URL:
          <div className="select-container">
            <input autoFocus={true} maxLength={150} type="text" value={inputUrl} onChange={handleInputChange} placeholder={getPlaceHolder()} />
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
        {(activeApi==='book' || activeApi==='game') && (
          <label>
          {activeApi=== 'book' ? 'Wybierz format' : 'Wybierz platformę'}
          <div className="select-container">
            <select className="select-dropdown" value={platformOrVersion} onChange={handlePlatformOrVersionChange}>
              <option value="" className="select-option">-</option>
              {choosePlatformOrVersion(activeApi).map((option) => (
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
