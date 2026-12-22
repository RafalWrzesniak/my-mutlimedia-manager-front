import { useState, useEffect } from 'react';
import '../../css/loader.css';
import { RingLoader } from 'react-spinners';
import { COLORS } from '../../config/colors';

const InitLoader = ({ loading }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (!loading) {
            return undefined;
        }
        const interval = setInterval(() => {
            setProgress(prevProgress => (prevProgress < 100 ? prevProgress + 1 : 0));
        }, 120);
        return () => {
            clearInterval(interval);
            setProgress(0);
        };
    }, [loading]);

    return (
        <div className={`loader-container ${loading ? 'visible' : ''}`}>
            <RingLoader color={COLORS.accent} loading={loading} size={130} />
            {/* Plain progress bar: @ramonak/react-progress-bar crashed the app under Vite (nested CommonJS default export). */}
            <div className="init-progress" role="progressbar" aria-label="Ładowanie" aria-valuemin={0} aria-valuemax={100}
                 aria-valuenow={progress}>
                <div className="init-progress-fill" style={{ width: `${progress}%`, transition: progress === 0 ? 'none' : undefined }} />
            </div>
        </div>
    );
};

export default InitLoader;
