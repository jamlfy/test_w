import { render, screen } from '@testing-library/react';
import { ErrorCard, LoadingCard } from './PageState';

describe('PageState', () => {
  it('renders loading', () => {
    render(<LoadingCard />);
    expect(screen.getByText('Cargando producto...')).toBeInTheDocument();
  });

  it('renders error', () => {
    render(<ErrorCard />);
    expect(screen.getByText(/No se pudo cargar el producto/)).toBeInTheDocument();
  });
});
