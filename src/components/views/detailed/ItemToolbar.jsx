import '../../../css/item-toolbar.css';
import { useState } from 'react';
import { addItemToList, finishItem, removeItemFromList, saveVariant } from '../../api/MultimediaManagerApi';
import { mediaTypeOf } from '../../../config/mediaTypes';
import { formatDate, todayIsoDate, tabToApi } from '../../utils/Utils';
import RegularButton from '../../basic/RegularButton';
import { MdDone } from 'react-icons/md';
import DropdownButton from '../../basic/DropdownButton';
import { useTaskActions } from '../../../state/TaskStatusContext';
import { IoCheckmarkDoneSharp } from 'react-icons/io5';
import { IoIosCloseCircleOutline } from "react-icons/io";


const ItemToolbar = ({ lists, item, addItemToListId, removeItemFromListId, updateItem, closeDetails }) => {
  const taskService = useTaskActions();
  
  const mediaType = mediaTypeOf(item.type);
  const variant = mediaType?.variant;

  const [selectedVariant, setSelectedVariant] = useState((variant && item[variant.itemField]) || '');
  const [finishedOnDate, setFinishedOnDate] = useState(item.finishedOn || todayIsoDate());
  const [timeSpent, setTimeSpent] = useState(item.playedHours ?? '');
  const [showingFinishButton, setShowingFinishButton] = useState(false);

  const toOption = (list) => ({ value: list.id, label: list.name, listType: list.listType });
  const listMappedToOptions = lists.map(toOption);
  const listsContainingItem = lists.filter((list) => list.items.some((listItem) => listItem.id === item.id)).map(toOption);

  const addItemToListFunc = (list) => {
    addItemToList(item.id, list.value, tabToApi(list.listType))
      .catch(error => taskService.setError(error, `Nie udało się zapisać na serwerze dodania do listy "${list.label}"`));
    addItemToListId(item, list.value)
  };

  const removeItemFromListFunc = (list) => {
    removeItemFromList(item.id, list.value, tabToApi(list.listType))
      .catch(error => taskService.setError(error, `Nie udało się zapisać na serwerze usunięcia z listy "${list.label}"`));
    removeItemFromListId(item, list.value)
  };

  const changeVariant = (event) => {
    const value = event.target.value;
    setSelectedVariant(value);
    saveVariant(mediaType.api, item.id, value)
      .catch(error => taskService.setError(error, variant.saveError));
    updateItem({ ...item, [variant.itemField]: value });
  }

  const showFinishingButton = () => {
    setShowingFinishButton(true);
  }

  const handleFinishOnChange = (event) => {
    setFinishedOnDate(event.target.value)
  }  

  const handleTimeSpentChange = (event) => {
    let newValue = event.target.value;
    if(newValue.length < 5) {
      setTimeSpent(newValue)
    }
  }  
  
  const acceptFinishedOn = async () => {
    if(finishedOnDate !== item.finishedOn || timeSpent !== item.playedHours) {
      try {
        await finishItem(item.id, finishedOnDate, timeSpent, mediaType.api);
      } catch (error) {
        taskService.setError(error, 'Nie udało się zapisać daty ukończenia');
        setShowingFinishButton(false);
        return;
      }
      const finishedItem = { ...item, finishedOn: finishedOnDate };
      if(timeSpent && timeSpent !== item.playedHours) {
        finishedItem.playedHours = timeSpent;
      }
      updateItem(finishedItem);
    }    
    setShowingFinishButton(false)
  }

  return (
    <div className="item-toolbar">
      <div className='horizontal-container'>
        <DropdownButton
            options={listMappedToOptions}
            selectedOptions={listsContainingItem}
            placeholder='Wybierz liste'
            isMulti={true}
            onSelected={addItemToListFunc}
            onDeselected={removeItemFromListFunc}
        />
        <button type='button' className='close-detailed unstyled-button' aria-label='Zamknij szczegóły' title='Zamknij szczegóły' onClick={closeDetails}>
          <IoIosCloseCircleOutline aria-hidden='true' />
        </button>
      </div>
      <div className='horizontal-container'>
          {(!showingFinishButton && item.finishedOn) && (<RegularButton onClick={showFinishingButton} text={formatDate(item.finishedOn)} extraStyle='always-big' icon={<IoCheckmarkDoneSharp style={ {color: 'var(--selected)'} }/>} />)}
          {(!showingFinishButton && !item.finishedOn) && (<RegularButton onClick={showFinishingButton} text='Ukończ' extraStyle='always-big' icon={<MdDone/>} />)}
          {(!showingFinishButton && item.playedHours) && (<button type='button' onClick={showFinishingButton} className='finish-hours unstyled-button' aria-label={`Czas gry: ${item.playedHours} godzin`}>{`${item.playedHours}h`}</button>)}  

          {(showingFinishButton) && (
            <div className='horizontal-container-small'>
              <input className='finish-date-input' aria-label='Data ukończenia' maxLength={10} type="date" value={finishedOnDate} onChange={handleFinishOnChange} />
              {(mediaType?.tracksPlayedHours) && (
                <input className='finish-date-time' aria-label='Czas gry w godzinach' placeholder='czas' type="number" value={timeSpent} onChange={handleTimeSpentChange} />                
              )}
              <button type='button' className='finish-icon unstyled-button' aria-label='Zapisz ukończenie' title='Zapisz ukończenie' onClick={acceptFinishedOn}>
                <MdDone aria-hidden='true' />
              </button>
            </div>
          )}

            {variant && (
              <select className="select-wrapper" aria-label={variant.chooseLabel} value={selectedVariant} onChange={changeVariant} >
                <option hidden={true} value='' className="select-option">{variant.placeholder}</option>
                {variant.options.map((option) => (
                  <option key={option.value} value={option.value} className="select-option">{option.label}</option>
                ))}
              </select>
            )}

        </div>
      
    </div>
  );
};

export default ItemToolbar;
