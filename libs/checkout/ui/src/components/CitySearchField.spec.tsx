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

    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Bog' },
    });
    expect(onChange).toHaveBeenLastCalledWith('Bog');
    expect(global.fetch).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole('button', { name: 'Bogotá, Colombia' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bogotá, Colombia' }));
    expect(onChange).toHaveBeenLastCalledWith('Bogotá');
  });

  it('shows error when search fails and allows manual value', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('network'));

    const onChange = jest.fn();
    render(<CitySearchField value="" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Cali' },
    });
    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    expect(
      await screen.findByText('No se pudo buscar la ciudad'),
    ).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith('Cali');
  });

  it('clears search state when query is shorter than 2 chars', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [
        { display_name: 'Bogotá, Colombia', address: { city: 'Bogotá' } },
      ],
    });

    const onChange = jest.fn();
    render(<CitySearchField value="" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Bo' },
    });
    await act(async () => {
      jest.advanceTimersByTime(350);
    });
    expect(
      await screen.findByRole('button', { name: 'Bogotá, Colombia' }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'B' } });

    expect(
      screen.queryByRole('button', { name: 'Bogotá, Colombia' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Buscando...')).not.toBeInTheDocument();
    expect(
      screen.queryByText('No se pudo buscar la ciudad'),
    ).not.toBeInTheDocument();
  });

  it('reopens results on focus when previous results exist', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [
        { display_name: 'Bogotá, Colombia', address: { city: 'Bogotá' } },
      ],
    });

    render(<CitySearchField value="" onChange={jest.fn()} />);
    const input = screen.getByLabelText('City');

    fireEvent.change(input, { target: { value: 'Bo' } });
    await act(async () => {
      jest.advanceTimersByTime(350);
    });
    expect(
      await screen.findByRole('button', { name: 'Bogotá, Colombia' }),
    ).toBeInTheDocument();

    fireEvent.blur(input);
    fireEvent.focus(input);

    expect(
      screen.getByRole('button', { name: 'Bogotá, Colombia' }),
    ).toBeInTheDocument();
  });

  it('syncs input when value prop changes externally', () => {
    const onChange = jest.fn();
    const { rerender } = render(<CitySearchField value="Bogota" onChange={onChange} />);
    expect(screen.getByLabelText('City')).toHaveValue('Bogota');

    rerender(<CitySearchField value="Medellin" onChange={onChange} />);

    expect(screen.getByLabelText('City')).toHaveValue('Medellin');
  });
});
