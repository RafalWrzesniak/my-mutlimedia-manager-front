import '../../../css/detailed-window.css';
import { mediaTypeOfItem } from '../../../config/mediaTypes';
import { displayTitle, formatDate, formatTime, listToString } from '../../utils/Utils';
import DetailedField from './DetailedField';
import ItemToolbar from './ItemToolbar';

const FORMATTERS = {
  date: formatDate,
  time: formatTime,
  list: listToString,
};

const DetailedWindow = ({
  item,
  tabLists,
  updateItem,
  addItemToListId,
  removeItemFromListId,
  taskService,
  closeDetails,
}) => {
  const mediaType = mediaTypeOfItem(item);
  if (!mediaType) {
    return null;
  }

  const fields = mediaType.detailFields.filter((field) => !field.when || field.when(item));

  return (
    <div className="detailed-window">
      <ItemToolbar
        item={item}
        lists={tabLists}
        updateItem={updateItem}
        addItemToListId={addItemToListId}
        removeItemFromListId={removeItemFromListId}
        taskService={taskService}
        closeDetails={closeDetails}
      />
      <img className="image" src={item.webImageUrl} alt={mediaType.imageAlt} />
      <div className="title">
        <a href={item[mediaType.urlKey]} target="_blank" rel="noopener noreferrer">
          {displayTitle(item)}
        </a>
      </div>
      <div className="detailed-fields">
        {fields.map((field) => {
          const value = field.value(item);
          const format = FORMATTERS[field.format];
          return <DetailedField key={field.label} description={field.label} value={format ? format(value) : value} />;
        })}
      </div>
      <DetailedField description="Opis" value={item[mediaType.descriptionKey]} justified={true} />
    </div>
  );
};

export default DetailedWindow;
