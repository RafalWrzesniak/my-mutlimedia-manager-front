import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { TaskStatusProvider } from './state/TaskStatusContext';

const container = document.getElementById('root');
const root = createRoot(container);
root.render(
  <TaskStatusProvider>
    <App />
  </TaskStatusProvider>,
);
