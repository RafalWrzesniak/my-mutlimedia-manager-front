import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Toolbar from './Toolbar';
import { MEDIA_TYPES } from '../../config/mediaTypes';

const renderToolbar = (searchText = '') => {
  const mediaType = MEDIA_TYPES[0];
  return render(
    <Toolbar
      activeTab={mediaType.listType}
      sort={{ key: mediaType.sortFields[0].value, direction: 'ASC' }}
      search={{ field: mediaType.searchFields[0].value, text: searchText }}
      recentlyDone={false}
      showTitle={false}
      waitingForSync={false}
      onAddItem={vi.fn()}
      onRecentlyDoneToggle={vi.fn()}
      onSortKeyChange={vi.fn()}
      onSortDirectionToggle={vi.fn()}
      onSearchChange={vi.fn()}
      onShowTitleChange={vi.fn()}
    />,
  );
};

describe('Toolbar', () => {
  // The panel is hidden by CSS on phones only; here we check the state the CSS relies on.
  it('opens and closes the filters panel with the "Filtry" button', async () => {
    renderToolbar();
    const toggle = screen.getByRole('button', { name: 'Filtry' });
    const panel = document.getElementById(toggle.getAttribute('aria-controls'));

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(panel).not.toHaveClass('open');
    expect(panel).toContainElement(screen.getByLabelText('Wyszukiwanie'));

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toHaveClass('open');

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('tells on the "Filtry" button that a search is on', () => {
    renderToolbar('Bo');
    expect(screen.getByRole('button', { name: 'Filtry (wyszukiwanie aktywne)' })).toBeInTheDocument();
  });
});
