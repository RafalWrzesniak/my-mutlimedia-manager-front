import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Paginator from './Paginator';

describe('Paginator', () => {
  it('renders nothing for a single page', () => {
    const { container } = render(<Paginator totalPages={1} currentPage={0} onPageChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the position and moves between pages', async () => {
    const onPageChange = vi.fn();
    render(<Paginator totalPages={3} currentPage={1} onPageChange={onPageChange} />);

    expect(screen.getByText('2 / 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dalej' }));
    await userEvent.click(screen.getByRole('button', { name: 'Wstecz' }));
    expect(onPageChange.mock.calls).toEqual([[2], [0]]);
  });

  it('disables the buttons at the edges', () => {
    const { rerender } = render(<Paginator totalPages={2} currentPage={0} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Wstecz' })).toBeDisabled();
    rerender(<Paginator totalPages={2} currentPage={1} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Dalej' })).toBeDisabled();
  });
});
