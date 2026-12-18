import '../../../css/detailed-window.css';
import { mediaTypeOf } from '../../../config/mediaTypes';
import { formatDate, formatTime, listToString } from '../../utils/Utils';
import DetailedField from './DetailedField';
import ItemToolbar from './ItemToolbar';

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
  if (!mediaType) {
    return null;
  }

  const fields = mediaType.detailFields.filter((field) => !field.when || field.when(item));

  return (
    <div className="detailed-window">
      <ItemToolbar
        key={item.id}
        item={item}
        lists={tabLists}
        updateItem={updateItem}
        addItemToListId={addItemToListId}
        removeItemFromListId={removeItemFromListId}
        closeDetails={closeDetails}
      />
      <img className="image" src={item.webImageUrl} alt={mediaType.imageAlt} />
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
      <DetailedField description="Opis" value={item[mediaType.descriptionKey]} justified={true} />
    </div>
  );
};

export default DetailedWindow;
