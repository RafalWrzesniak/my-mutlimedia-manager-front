import Item from './Item';

const Content = ({ gridRef, items, activeItem, onItemChange, showTitle }) => {
  
  const handleItemClick = (item) => {
    onItemChange(item);
  };

  return (
    <div className="content" ref={gridRef}>
      {items.map((item) => (
        <div key={item.id} className="item">
          <Item
            product={item}
            isActive={activeItem ? item.id === activeItem.id : false}
            onItemClick={() => handleItemClick(item)}
            showTitle={showTitle}
          />
        </div>
      ))}
    </div>
  );
};

export default Content;