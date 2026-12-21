import { AiOutlineAppstoreAdd, AiOutlineFileDone } from 'react-icons/ai';
import { BsSortDown, BsSortUp } from 'react-icons/bs';
import { MdKeyboardArrowDown, MdTune } from 'react-icons/md';
import { useState } from 'react';
import '../../css/toolbar.css';
import RegularButton from '../basic/RegularButton';
import ToggleSwitch from '../basic/ToggleSwitch';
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
  // Phones only: sorting, search and the titles switch sit in a panel behind "Filtry" (on desktop the CSS always shows them).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchActive = search.text.trim() !== '';

  return (
    <div className="toolbar" >
      <RegularButton text='Dodaj' icon={<AiOutlineAppstoreAdd/>} onClick={onAddItem} disabled={disabled} />
      <RegularButton text='Ostatnie' icon={<AiOutlineFileDone/>} onClick={onRecentlyDoneToggle} isActive={recentlyDone} />
      <button
        type="button"
        className={`regular-button filters-toggle${filtersOpen ? ' open' : ''}`}
        aria-expanded={filtersOpen}
        aria-controls="toolbar-filters"
        aria-label={searchActive ? 'Filtry (wyszukiwanie aktywne)' : undefined}
        onClick={() => setFiltersOpen((open) => !open)}>
        <div className="button-icon"><MdTune /></div>
        Filtry
        <MdKeyboardArrowDown className="filters-arrow" aria-hidden="true" />
        {searchActive && <span className="filters-dot" aria-hidden="true" />}
      </button>

      <div id="toolbar-filters" className={`toolbar-filters${filtersOpen ? ' open' : ''}`}>
        <select className="select-wrapper" aria-label="Sortowanie" value={sort.key} onChange={(event) => onSortKeyChange(event.target.value)} disabled={disabled} >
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
          <input type="text" className="search-input" aria-label="Wyszukiwanie" value={search.text} placeholder="Wyszukiwanie..."
            disabled={disabled} maxLength={15} onChange={(event) => onSearchChange(search.field, event.target.value)} />
            <select className="select-input" aria-label="Szukaj w polu" onChange={(event) => onSearchChange(event.target.value, search.text)} value={search.field} disabled={disabled} >
              {mediaType.searchFields.map((option) => (
                <option className="select-option" key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
        </div>

        <ToggleSwitch label='Tytuły' checked={showTitle} onChange={onShowTitleChange} />
      </div>

    </div>
  );
};

export default Toolbar;
