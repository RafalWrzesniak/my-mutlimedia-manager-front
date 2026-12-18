import '../../css/tab-menu.css';
import { MEDIA_TYPES } from '../../config/mediaTypes';

const TabMenu = ({ activeTab, onTabChange }) => (
  <div className="tab-menu">
    {MEDIA_TYPES.map(({ listType, label, icon: Icon }) => (
      <button
        type="button"
        key={listType}
        className={`tab unstyled-button ${activeTab === listType ? 'active' : ''}`}
        aria-pressed={activeTab === listType}
        onClick={() => onTabChange(listType)}
      >
        <Icon className="tab-icon" aria-hidden="true" />
        {label}
      </button>
    ))}
  </div>
);

export default TabMenu;
