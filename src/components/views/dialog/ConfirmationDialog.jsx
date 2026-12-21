import Modal from 'react-modal';
import '../../../css/add-item-dialog.css';
import RegularButton from '../../basic/RegularButton';

const ConfirmationDialog = ({ isOpen, onClose, dialogTitle, secondaryText, onUserConfirm, position, confirmText = 'Potwierdź' }) => {

  const onConfirm = () => {
    onUserConfirm();
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onRequestClose={onClose} contentLabel={dialogTitle} className="add-item-dialog-content" overlayClassName="add-item-dialog-overlay" style={position}>
      <h2>{dialogTitle}</h2>
      <p className="dialog-text">{secondaryText}</p>
      <div className="horizontal-container-right">
        <RegularButton text={confirmText} onClick={onConfirm} extraStyle='small' danger />
        <RegularButton text='Anuluj' onClick={onClose} extraStyle='small' />
      </div>
    </Modal>
  );
};

export default ConfirmationDialog;
