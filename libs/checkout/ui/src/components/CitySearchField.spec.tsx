import { act, fireEvent, render, screen } from '@testing-library/react';
import { CitySearchField } from './CitySearchField';

describe('CitySearchField', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
  });

  it('searches cities with debounce and selects a result', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [
        { display_name: 'Bogotá, Colombia', address: { city: 'Bogotá' } },
        { display_name: 'Bogotá D.C., Colombia', address: { city: 'Bogotá' } },
      ],
    });

    const onChange = jest.fn();
    render(<CitySearchField value="" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Bog' } });
    expect(onChange).toHaveBeenLastCalledWith('Bog');
    expect(global.fetch).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Bogotá, Colombia' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bogotá, Colombia' }));
    expect(onChange).toHaveBeenLastCalledWith('Bogotá');
  });

  it('shows error when search fails and allows manual value', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('network'));

    const onChange = jest.fn();
    render(<CitySearchField value="" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Cali' } });
    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    expect(await screen.findByText('No se pudo buscar la ciudad')).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith('Cali');
  });
});
