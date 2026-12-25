import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sidebar from './Sidebar';
import { TaskStatusProvider } from '../../state/TaskStatusContext';

const ALL = { id: 'all', name: 'Wszystkie książki', isAllList: true, items: [{}, {}, {}] };
const FAVOURITES = { id: 'fav', name: 'Ulubione', isAllList: false, items: [{}] };

const sidebarWith = ({ activeList = FAVOURITES.id, waitingForSync = false } = {}) => (
  <TaskStatusProvider>
    <Sidebar
      lists={[ALL, FAVOURITES]}
      activeList={activeList}
      activeApi="BOOK_LIST"
      waitingForSync={waitingForSync}
      onListChange={vi.fn()}
      addNewList={vi.fn()}
      renameList={vi.fn()}
      removeListInApp={vi.fn()}
    />
  </TaskStatusProvider>
);

const renderSidebar = (options) => render(sidebarWith(options));

// The three list actions in their order in the row, also the one hidden from assistive technology.
const listActions = () => [...document.querySelectorAll('.sidebar-menu button')];
// Looked up in the DOM: hidden from assistive technology, it has no accessible name for an "all" list.
const deleteButton = () => listActions().find((button) => button.textContent === 'Usuń');

describe('Sidebar list actions', () => {
  it('offers adding, renaming and deleting for an ordinary list', () => {
    renderSidebar();

    expect(listActions().map((button) => button.textContent)).toEqual(['Dodaj', 'Edytuj', 'Usuń']);
    for (const name of ['Dodaj', 'Edytuj', 'Usuń']) {
      expect(screen.getByRole('button', { name })).toBeEnabled();
    }
    expect(deleteButton()).not.toHaveClass('button-invisible');
  });

  // The button stays in the row (only invisible), so "Dodaj" and "Edytuj" keep their size and place.
  it('keeps "Usuń" in its place but hidden and unusable for an "all" list', async () => {
    const user = userEvent.setup();
    renderSidebar({ activeList: ALL.id });

    expect(listActions().map((button) => button.textContent)).toEqual(['Dodaj', 'Edytuj', 'Usuń']);
    expect(screen.queryByRole('button', { name: 'Usuń' })).not.toBeInTheDocument();
    expect(deleteButton()).toHaveClass('button-invisible');
    expect(deleteButton()).toHaveAttribute('aria-hidden', 'true');
    expect(deleteButton()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Edytuj' })).toBeEnabled();

    await user.click(deleteButton());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  // The fade in and out is a CSS transition, which needs the same element, not a new one.
  it('hides and shows the same "Usuń" button when the active list changes', () => {
    const { rerender } = renderSidebar();
    const button = deleteButton();

    rerender(sidebarWith({ activeList: ALL.id }));
    expect(deleteButton()).toBe(button);
    expect(button).toHaveClass('button-invisible');

    rerender(sidebarWith({ activeList: FAVOURITES.id }));
    expect(deleteButton()).toBe(button);
    expect(button).not.toHaveClass('button-invisible');
  });

  it('shows all actions greyed out, not hidden, while the lists synchronize', () => {
    renderSidebar({ waitingForSync: true });

    for (const name of ['Dodaj', 'Edytuj', 'Usuń']) {
      const button = screen.getByRole('button', { name });
      expect(button).toBeDisabled();
      expect(button).not.toHaveClass('button-invisible');
    }
  });

  it('still hides "Usuń" for an "all" list while the lists synchronize', () => {
    renderSidebar({ activeList: ALL.id, waitingForSync: true });

    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Edytuj' })).toBeDisabled();
    expect(deleteButton()).toHaveClass('button-invisible');
  });

  it('opens the matching dialog from each action', async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.click(screen.getByRole('button', { name: 'Dodaj' }));
    expect(screen.getByRole('dialog', { name: 'Dodaj nową listę' })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Edytuj' }));
    expect(screen.getByRole('dialog', { name: 'Zmień nazwę listy' })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Usuń' }));
    expect(screen.getByRole('dialog', { name: 'Usunąć listę „Ulubione”?' })).toBeInTheDocument();
  });
});
