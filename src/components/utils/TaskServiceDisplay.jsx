import { RingLoader } from 'react-spinners';
import { COLORS } from '../../config/colors';
import '../../css/loader.css';

const TaskServiceDisplay = ({ task, loading }) => {

    return (
      <div className="task-display">
        <div className={`small-loader${loading ? '-visible' : ''}`}>
            <RingLoader color={COLORS.accent} size={20} />
        </div>
        <div className="displayed-task-text">
          {task}
        </div>
      </div>
    );
};

export default TaskServiceDisplay;
