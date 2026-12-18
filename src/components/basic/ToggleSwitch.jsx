import '../../css/toggle-switch.css';

// An on/off switch with its label, the same height and frame as the other toolbar controls.
const ToggleSwitch = ({ label, checked, onChange, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    className={`toggle-switch${checked ? ' toggle-switch-on' : ''}`}
    onClick={() => onChange(!checked)}
    disabled={disabled}
  >
    <span className="toggle-switch-track" aria-hidden="true">
      <span className="toggle-switch-knob" />
    </span>
    {label}
  </button>
);

export default ToggleSwitch;
