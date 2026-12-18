import { useState, useEffect } from 'react';
import '../../css/loader.css';
import { RingLoader } from 'react-spinners';
import { COLORS } from '../../config/colors';

const InitLoader = ({ loading }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        let interval;
        if (loading) {
            interval = setInterval(() => {
                setProgress(prevProgress => (prevProgress < 120 ? prevProgress + 1 : 120));
            }, 120);
        } else {
            clearInterval(interval);
            setProgress(0);
        }

        return () => clearInterval(interval);
    }, [loading]);

    return (
        <div className={`loader-container ${loading ? 'visible' : ''}`}>
            <RingLoader color={COLORS.blue} loading={loading} size={130} />
            {/* Plain progress bar: @ramonak/react-progress-bar crashed the app under Vite (nested CommonJS default export). */}
            <div className="init-progress" role="progressbar" aria-label="Ładowanie" aria-valuemin={0} aria-valuemax={100}
                 aria-valuenow={Math.min(progress, 100)}>
                <div className="init-progress-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
            </div>
        </div>
    );
};

export default InitLoader;
