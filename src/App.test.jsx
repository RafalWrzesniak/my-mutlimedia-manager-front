import React from 'react';
import { render, screen } from '@testing-library/react';

it('renders without crashing', async () => {
  const container = document.createElement('div');
  container.id = 'root';
  document.body.appendChild(container);
  const { default: App } = await import('./App');

  render(<App />, { container });

  expect(screen.getByRole('heading', { name: 'Logowanie' })).toBeInTheDocument();
});
