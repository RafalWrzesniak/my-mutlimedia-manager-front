import '../../css/regular-button.css';

const RegularButton = ({ text, label, icon, onClick, disabled, isActive, extraStyle, danger, invisible, type = 'button' }) => {

    return (
        <button
            type={type}
            onClick={onClick}
            aria-label={label}
            data-tooltip={label}
            aria-pressed={isActive === undefined ? undefined : isActive}
            className={`regular-button${extraStyle ? `-${extraStyle}` : ""}${isActive ? "-actived" : ""}${danger ? " button-danger" : ""}${invisible ? " button-invisible" : ""}`}
            aria-hidden={invisible || undefined}
            disabled={disabled || invisible}>

            {icon && (<div className='button-icon'>{icon}</div>)}
            {text}
        </button>  
    );
  }
  
  export default RegularButton;