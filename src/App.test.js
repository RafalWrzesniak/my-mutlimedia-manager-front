import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

it('renders without crashing', () => {
  const container = document.createElement('div');
  container.id = 'root';
  document.body.appendChild(container);
  const App = require('./App').default;

  const root = createRoot(container);
  act(() => {
    root.render(<App />);
  });
  act(() => {
    root.unmount();
  });
  container.remove();
});
