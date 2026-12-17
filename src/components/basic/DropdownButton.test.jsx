import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DropdownButton from './DropdownButton';

const options = [
  { value: 'a', label: 'Lista A' },
  { value: 'b', label: 'Lista B' },
  { value: 'c', label: 'Lista C' },
];

async function openMenu() {
  await userEvent.click(screen.getByText('Wybierz liste'));
}

describe('DropdownButton (multi)', () => {
  it('reports a newly selected option', async () => {
    const onSelected = vi.fn();
    render(
      <DropdownButton
        options={options}
        initialOptions={[]}
        placeholder="Wybierz liste"
        isMulti
        onSelected={onSelected}
        onDeselected={vi.fn()}
      />,
    );

    await openMenu();
    await userEvent.click(screen.getByText('Lista B'));

    expect(onSelected).toHaveBeenCalledWith(options[1]);
  });

  it('reports a removed option', async () => {
    const onDeselected = vi.fn();
    render(
      <DropdownButton
        options={options}
        initialOptions={[options[0], options[2]]}
        placeholder="Wybierz liste"
        isMulti
        onSelected={vi.fn()}
        onDeselected={onDeselected}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Remove Lista C' }));

    expect(onDeselected).toHaveBeenCalledWith(options[2]);
    expect(screen.queryByText('Lista C')).not.toBeInTheDocument();
  });
});
