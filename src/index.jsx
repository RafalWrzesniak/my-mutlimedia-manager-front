import { createRoot } from 'react-dom/client';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/700.css';
import '@fontsource/cormorant-garamond/500-italic.css';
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
