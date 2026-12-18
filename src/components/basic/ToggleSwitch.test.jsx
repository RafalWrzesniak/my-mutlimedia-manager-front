import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ToggleSwitch from './ToggleSwitch';

describe('ToggleSwitch', () => {
  it('shows its state and reports the opposite one when clicked', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<ToggleSwitch label="Tytuły" checked={false} onChange={onChange} />);

    const toggle = screen.getByRole('switch', { name: 'Tytuły' });
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(onChange).toHaveBeenLastCalledWith(true);

    rerender(<ToggleSwitch label="Tytuły" checked onChange={onChange} />);
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });
});
