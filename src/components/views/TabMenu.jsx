import '../../css/tab-menu.css';
import { MEDIA_TYPES } from '../../config/mediaTypes';

const TabMenu = ({ activeTab, onTabChange }) => (
  <div className="tab-menu">
    {MEDIA_TYPES.map(({ listType, label, icon: Icon }) => (
      <div
        key={listType}
        className={`tab ${activeTab === listType ? 'active' : ''}`}
        onClick={() => onTabChange(listType)}
      >
        <Icon className="tab-icon" />
        {label}
      </div>
    ))}
  </div>
);

export default TabMenu;
