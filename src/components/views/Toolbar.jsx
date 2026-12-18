import { AiOutlineAppstoreAdd, AiOutlineFileDone } from 'react-icons/ai';
import { BsSortDown, BsSortUp } from 'react-icons/bs';
import '../../css/toolbar.css';
import RegularButton from '../basic/RegularButton';
import Switch from "react-switch";
import { mediaTypeOf } from '../../config/mediaTypes';

const Toolbar = ({
  activeTab,
  sort,
  search,
  recentlyDone,
  showTitle,
  waitingForSync,
  onAddItem,
  onRecentlyDoneToggle,
  onSortKeyChange,
  onSortDirectionToggle,
  onSearchChange,
  onShowTitleChange,
}) => {
  const mediaType = mediaTypeOf(activeTab);
  const disabled = recentlyDone || waitingForSync;

  return (
    <div className="toolbar" >
      <RegularButton text='Dodaj' icon={<AiOutlineAppstoreAdd/>} onClick={onAddItem} disabled={disabled} />
      <RegularButton text='Ostatnie' icon={<AiOutlineFileDone/>} onClick={onRecentlyDoneToggle} isActive={recentlyDone} />

      <select className="select-wrapper" value={sort.key} onChange={(event) => onSortKeyChange(event.target.value)} disabled={disabled} >
        {mediaType.sortFields.map((option) => (
          <option className="select-option" key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {sort.direction === 'DESC' ?
        <RegularButton text='Malejąco' icon={<BsSortDown/>} onClick={onSortDirectionToggle} disabled={disabled} /> :
        <RegularButton text='Rosnąco' icon={<BsSortUp/>} onClick={onSortDirectionToggle} disabled={disabled} />
      }
      <div className="input-with-select">
        <input type="text" className="search-input" value={search.text} placeholder="Wyszukiwanie..."
          disabled={disabled} maxLength={15} onChange={(event) => onSearchChange(search.field, event.target.value)} />
          <select className="select-input" onChange={(event) => onSearchChange(event.target.value, search.text)} value={search.field} disabled={disabled} >
            {mediaType.searchFields.map((option) => (
              <option className="select-option" key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
      </div>

      <div className={'title-switch'}>
        <Switch onChange={onShowTitleChange} checked={showTitle} offColor={'#3b3b3b'} onColor={'#21d810'} height={15} width={35} offHandleColor={'#ebebeb'} onHandleColor={'#ebebeb'} />
        Tytuły
      </div>

    </div>
  );
};

export default Toolbar;
