import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DropdownButton from './DropdownButton';

const options = [
  { value: 'a', label: 'Lista A' },
  { value: 'b', label: 'Lista B' },
  { value: 'c', label: 'Lista C' },
];

// Like ItemToolbar: the parent owns the selection and updates it from the callbacks.
function Controlled({ initial, onSelected = vi.fn(), onDeselected = vi.fn() }) {
  const [selected, setSelected] = useState(initial);
  return (
    <DropdownButton
      options={options}
      selectedOptions={selected}
      placeholder="Wybierz liste"
      isMulti
      onSelected={(option) => {
        onSelected(option);
        setSelected((current) => [...current, option]);
      }}
      onDeselected={(option) => {
        onDeselected(option);
        setSelected((current) => current.filter((o) => o.value !== option.value));
      }}
    />
  );
}

async function openMenu() {
  await userEvent.click(screen.getByText('Wybierz liste'));
}

describe('DropdownButton (multi)', () => {
  it('reports a newly selected option', async () => {
    const onSelected = vi.fn();
    render(<Controlled initial={[]} onSelected={onSelected} />);

    await openMenu();
    await userEvent.click(screen.getByText('Lista B'));

    expect(onSelected).toHaveBeenCalledWith(options[1]);
  });

  it('reports a removed option', async () => {
    const onDeselected = vi.fn();
    render(<Controlled initial={[options[0], options[2]]} onDeselected={onDeselected} />);

    await userEvent.click(screen.getByRole('button', { name: 'Remove Lista C' }));

    expect(onDeselected).toHaveBeenCalledWith(options[2]);
    expect(screen.queryByText('Lista C')).not.toBeInTheDocument();
  });

  it('shows the selection it is given', () => {
    const { rerender } = render(
      <DropdownButton options={options} selectedOptions={[options[0]]} placeholder="Wybierz liste" isMulti onSelected={vi.fn()} onDeselected={vi.fn()} />,
    );
    expect(screen.getByText('Lista A')).toBeInTheDocument();

    rerender(
      <DropdownButton options={options} selectedOptions={[options[1]]} placeholder="Wybierz liste" isMulti onSelected={vi.fn()} onDeselected={vi.fn()} />,
    );
    expect(screen.queryByText('Lista A')).not.toBeInTheDocument();
    expect(screen.getByText('Lista B')).toBeInTheDocument();
  });
});
