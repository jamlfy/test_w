import { render, screen } from '@testing-library/react';
import { AppHeader } from './AppHeader';

describe('AppHeader', () => {
  it('shows email when provided', () => {
    render(<AppHeader email="demo@store.test" />);
    expect(screen.getByText('demo@store.test')).toBeInTheDocument();
  });

  it('shows connecting state when no email', () => {
    render(<AppHeader email={null} />);
    expect(screen.getByText('Connecting...')).toBeInTheDocument();
  });
});
