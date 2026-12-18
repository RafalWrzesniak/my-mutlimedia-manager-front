import '../../../css/item-toolbar.css';
import { useState, useEffect } from 'react';
import { addItemToList, finishItem, removeItemFromList, saveVariant } from '../../api/MultimediaManagerApi';
import { mediaTypeOfItem } from '../../../config/mediaTypes';
import { formatDate, todayIsoDate, getFinishedOn, tabToApi } from '../../utils/Utils';
import RegularButton from '../../basic/RegularButton';
import { MdDone } from 'react-icons/md';
import DropdownButton from '../../basic/DropdownButton';
import { useTaskActions } from '../../../state/TaskStatusContext';
import { IoCheckmarkDoneSharp } from 'react-icons/io5';
import { IoIosCloseCircleOutline } from "react-icons/io";


const ItemToolbar = ({ lists, item, addItemToListId, removeItemFromListId, updateItem, closeDetails }) => {
  const taskService = useTaskActions();
  
  const mediaType = mediaTypeOfItem(item);
  const variant = mediaType?.variant;

  const [initDropdownLists, setInitDropdownLists] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [finishedOnDate, setFinishedOnDate] = useState('');
  const [timeSpent, setTimeSpent] = useState('');
  const [renderDropdownButton, setRenderDropDownButton] = useState(false);
  const [showingFinishButton, setShowingFinishButton] = useState(false);
  
  const listMappedToOptions = lists.map((list) => ({ value: list.id, label: list.name, listType: list.listType }));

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
    
  useEffect(() => {
    setRenderDropDownButton(false);
    setShowingFinishButton(false);
    setFinishedOnDate(getFinishedOn(item) ? getFinishedOn(item) : todayIsoDate())
    setTimeSpent(item.playedHours ? item.playedHours : '')
    setListsThatContainsItem();
    setSelectedVariant((variant && item[variant.itemField]) || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item])
 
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
    if(finishedOnDate !== getFinishedOn(item) || timeSpent !== item.playedHours) {
      try {
        await finishItem(item.id, finishedOnDate, timeSpent, mediaType.api);
      } catch (error) {
        taskService.setError(error, 'Nie udało się zapisać daty ukończenia');
        setShowingFinishButton(false);
        return;
      }
      const finishedItem = { ...item, finishedOn: finishedOnDate, [mediaType.finishedKey]: finishedOnDate };
      if(timeSpent && timeSpent !== item.playedHours) {
        finishedItem.playedHours = timeSpent;
      }
      updateItem(finishedItem);
    }    
    setShowingFinishButton(false)
  }

  const setListsThatContainsItem = () => {
    let foundLists = lists.filter(list => list.allItems.map(listItem => listItem.id).includes(item.id))
    let mappedLists = foundLists.map((list) => ({ value: list.id, label: list.name, listType: list.listType }));
    setInitDropdownLists(mappedLists);
    setRenderDropDownButton(true);
  }

  return (
    <div className="item-toolbar">
      <div className='horizontal-container'>
        {(renderDropdownButton) &&
            (<DropdownButton
                options={listMappedToOptions}
                initialOptions={initDropdownLists}
                placeholder='Wybierz liste'
                isMulti={true}
                onSelected={addItemToListFunc}
                onDeselected={removeItemFromListFunc}
            />)
        }
        <IoIosCloseCircleOutline className='close-detailed' onClick={closeDetails}/>
      </div>
      <div className='horizontal-container'>
          {(!showingFinishButton && getFinishedOn(item)) && (<RegularButton onClick={showFinishingButton} text={formatDate(getFinishedOn(item))} extraStyle='always-big' icon={<IoCheckmarkDoneSharp style={ {color: 'var(--my_green)'} }/>} />)}
          {(!showingFinishButton && !getFinishedOn(item)) && (<RegularButton onClick={showFinishingButton} text='Ukończ' extraStyle='always-big' icon={<MdDone/>} />)}
          {(!showingFinishButton && item.playedHours) && (<div onClick={showFinishingButton} className='finish-hours'>{`${item.playedHours}h`}</div>)}  

          {(showingFinishButton) && (
            <div className='horizontal-container-small'>
              <input className='finish-date-input' maxLength={10} type="date" value={finishedOnDate} onChange={handleFinishOnChange} />
              {(mediaType?.tracksPlayedHours) && (
                <input className='finish-date-time' placeholder='czas' type="number" value={timeSpent} onChange={handleTimeSpentChange} />                
              )}
              <MdDone className='finish-icon' onClick={acceptFinishedOn} />
            </div>
          )}

            {variant && (
              <select className="select-wrapper" value={selectedVariant} onChange={changeVariant} >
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
