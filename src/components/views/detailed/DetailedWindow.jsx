import '../../../css/detailed-window.css';
import { MdArrowBack } from 'react-icons/md';
import { mediaTypeOf } from '../../../config/mediaTypes';
import { formatDate, formatTime, listToString } from '../../utils/Utils';
import DetailedField from './DetailedField';
import ItemToolbar from './ItemToolbar';
import Cover, { useCover } from '../../basic/Cover';

const FORMATTERS = {
  date: formatDate,
  time: formatTime,
  list: listToString,
};

const isMissing = (value) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

const DetailedWindow = ({
  item,
  tabLists,
  updateItem,
  addItemToListId,
  removeItemFromListId,
  closeDetails,
}) => {
  const mediaType = mediaTypeOf(item.type);
  const cover = useCover(item.webImageUrl);
  if (!mediaType) {
    return null;
  }

  const fields = mediaType.detailFields.filter((field) => !field.when || field.when(item));

  return (
    <div className="detailed-window">
      {/* Phones only (the CSS hides it on desktop): the details cover the list, so they get a bar to go back. */}
      <div className="details-back-bar">
        <button type="button" className="details-back unstyled-button" onClick={closeDetails}>
          <MdArrowBack aria-hidden="true" />
          Wróć
        </button>
      </div>
      <ItemToolbar
        key={item.id}
        item={item}
        lists={tabLists}
        updateItem={updateItem}
        addItemToListId={addItemToListId}
        removeItemFromListId={removeItemFromListId}
        closeDetails={closeDetails}
      />
      <Cover className="image" src={item.webImageUrl} alt={mediaType.imageAlt} icon={mediaType.icon} cover={cover} />
      <div className="title">
        <a href={item[mediaType.urlKey]} target="_blank" rel="noopener noreferrer">
          {item.displayTitle}
        </a>
      </div>
      <div className="detailed-fields">
        {fields.map((field) => {
          const value = field.value(item);
          if (isMissing(value)) return null;
          const format = FORMATTERS[field.format];
          return <DetailedField key={field.label} description={field.label} value={format ? format(value) : value} />;
        })}
      </div>
      {!isMissing(item[mediaType.descriptionKey]) && (
        <DetailedField description="Opis" value={item[mediaType.descriptionKey]} justified={true} />
      )}
    </div>
  );
};

export default DetailedWindow;
