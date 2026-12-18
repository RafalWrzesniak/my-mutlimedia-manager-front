import { IoCheckmarkDoneSharp } from 'react-icons/io5';
import { AiOutlineFieldTime } from 'react-icons/ai';
import '../../css/item.css';
import { formatDate } from '../utils/Utils';
import { mediaTypeOf } from '../../config/mediaTypes';
import Cover, { useCover } from '../basic/Cover';

const Item = ({ product, isActive, onItemClick, showTitle }) => {
  const mediaType = mediaTypeOf(product.type);
  const cover = useCover(product.webImageUrl);

  const handleClick = () => {
    onItemClick();
  };

  const infos = [
    product.finishedOn && { icon: <IoCheckmarkDoneSharp />, text: formatDate(product.finishedOn) },
    product.playedHours && { icon: <AiOutlineFieldTime />, text: `${product.playedHours} godzin` },
  ].filter(Boolean);
  const placeholders = Math.max(0, (mediaType?.infoRows ?? 0) - infos.length);

  return (
    <div className='wholeItem'>
      <div className="item-button-wrapper">
        <button className={`item-button ${isActive ? 'active' : ''}`} onClick={handleClick}>
          <div className="item-image">
            <Cover className="item-cover" src={product.webImageUrl} alt="" icon={mediaType?.icon} cover={cover} />
            {(product.id.includes('serial')) && (
            <div className={`serial-info${isActive ? '-active' : ''}`}>SERIAL</div>
            )}
            <div className={`item-overlay${showTitle || cover.missing ? '-static' : ''}`}>
              <span className={"item-title"}>
                {product.displayTitle}
              </span>
            </div>
          </div>
        </button>
        <div className="item-infos">
          {infos.map(({ icon, text }) => (
            <div className="item-info" key={text}>
              <div className="item-finished-icon">{icon}</div>
              <label className="item-finished-on">{text}</label>
            </div>
          ))}
          {Array.from({ length: placeholders }, (_, i) => (
            <div className="item-info item-info-placeholder" key={`placeholder-${i}`} aria-hidden="true">
              <div className="item-finished-icon"><AiOutlineFieldTime /></div>
              <span className="item-finished-on">&nbsp;</span>
            </div>
          ))}
        </div>
      </div>
    </div>

  );
}

export default Item;
