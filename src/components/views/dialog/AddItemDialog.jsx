import { useRef, useState } from 'react';
import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import { createItemFromUrl } from '../../api/MultimediaManagerApi';
import RegularButton from '../../basic/RegularButton';
import { MdContentPaste } from 'react-icons/md';
import { mediaTypeByApi } from '../../../config/mediaTypes';
import { normalizeItem } from '../../../state/normalize';
import { useTaskActions } from '../../../state/TaskStatusContext';

function isHttpUrl(text) {
  try {
    const { protocol } = new URL(text);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

const AddItemForm = ({ inputRef, onClose, lists, activeApi, addItemToListId }) => {
  const taskService = useTaskActions();

  const mediaType = mediaTypeByApi(activeApi);
  const variant = mediaType?.variant;

  const [inputUrl, setInputUrl] = useState('');
  const [platformOrVersion, setPlatformOrVersion] = useState('');
  const [selectedList, setSelectedList] = useState('');
  const [urlError, setUrlError] = useState('');
  const url = inputUrl.trim();

  const handleInputChange = (event) => {
    setInputUrl(event.target.value);
    setUrlError('');
  };

  // Pasting a link is the usual way to add something on a phone; the CSS shows the button there only.
  const canPaste = typeof navigator !== 'undefined' && !!navigator.clipboard?.readText;
  const pasteUrl = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setInputUrl(text.trim());
      setUrlError('');
    } catch {
      // The user refused access to the clipboard; the field still accepts a long press and paste.
    }
    inputRef.current?.focus();
  };

  const allList = lists.find((list) => list.isAllList);

  const handleListChange = (event) => {
    setSelectedList(event.target.value);
  };

  const handlePlatformOrVersionChange = (event) => {
    setPlatformOrVersion(event.target.value);
  };

  const addItemToLists = (item) => {
    if (selectedList) {
      addItemToListId(item, selectedList);
    }
    const allList = lists.find((list) => list.listType === item.type && list.isAllList);
    if (allList) {
      addItemToListId(item, allList.id);
    }
  };

  const onAddItem = (event) => {
    event.preventDefault();
    if (!url || !mediaType) {
      return;
    }
    if (!isHttpUrl(url)) {
      setUrlError('Podaj pełny link, zaczynający się od http:// lub https://');
      return;
    }
    const { names } = mediaType;
    taskService.setTask(`Dodaję ${names.adding} z linku: ${url}`, true);
    const chosenVariant = platformOrVersion;
    createItemFromUrl(activeApi, url, selectedList, chosenVariant)
      .then((item) =>
        onSuccessAddItem(
          normalizeItem(
            variant && chosenVariant ? { ...item, [variant.itemField]: chosenVariant } : item,
            mediaType.listType,
          ),
        ),
      )
      .catch((error) => taskService.setError(error, `Nie udało utworzyć się ${names.failed} z podanego linku :(`));
    onClose();
  };

  const onSuccessAddItem = (item) => {
    addItemToLists(item);
    taskService.setTask(`"${item.displayTitle}" dodane do aplikacji`);
  };

  return (
    <form onSubmit={onAddItem} noValidate>
      <label>
        {mediaType ? mediaType.urlLabel : 'Link'}
        <div className="select-container url-row">
          <input
            ref={inputRef}
            maxLength={150}
            type="url"
            value={inputUrl}
            onChange={handleInputChange}
            aria-invalid={!!urlError}
            aria-describedby={urlError ? 'add-item-url-error' : undefined}
            placeholder={mediaType ? mediaType.urlPlaceholder : 'Url dodawanego obiektu'}
          />
          {canPaste && (
            <button type="button" className="regular-button-small paste-button" onClick={pasteUrl}>
              <MdContentPaste aria-hidden="true" />
              Wklej
            </button>
          )}
        </div>
      </label>
      {urlError && (
        <p id="add-item-url-error" role="alert" className="dialog-error">
          {urlError}
        </p>
      )}
      <label>
        Dodaj do listy:
        <div className="select-container">
          <select className="select-dropdown" value={selectedList} onChange={handleListChange}>
            <option value="" className="select-option">
              {allList ? `Tylko do „${allList.name}”` : '-'}
            </option>
            {lists.map((list) => (
              <option key={list.id} value={list.id} disabled={list.isAllList} className="select-option">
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
              <option value="" className="select-option">
                -
              </option>
              {variant.options.map((option) => (
                <option key={option.value} value={option.value} className="select-option">
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </label>
      )}
      <div className="horizontal-container-right">
        <RegularButton text="Dodaj" type="submit" extraStyle="small" disabled={!url} />
        <RegularButton text="Anuluj" onClick={onClose} extraStyle="small" />
      </div>
    </form>
  );
};

const AddItemDialog = ({ isOpen, onClose, position, lists, activeApi, addItemToListId }) => {
  const inputRef = useRef(null);

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      onAfterOpen={() => inputRef.current?.focus()}
      contentLabel="Dodaj nowy element"
      className="add-item-dialog-content"
      overlayClassName="add-item-dialog-overlay"
      style={position}
    >
      <h2>Dodaj nowy element</h2>
      <AddItemForm
        inputRef={inputRef}
        onClose={onClose}
        lists={lists}
        activeApi={activeApi}
        addItemToListId={addItemToListId}
      />
    </Modal>
  );
};

export default AddItemDialog;
