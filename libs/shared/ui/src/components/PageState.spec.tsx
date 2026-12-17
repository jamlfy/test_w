import { render, screen } from '@testing-library/react';
import { ErrorCard, LoadingCard } from './PageState';

describe('PageState', () => {
  it('renders loading', () => {
    render(<LoadingCard />);
    expect(screen.getByText('Loading product...')).toBeInTheDocument();
  });

  it('renders error', () => {
    render(<ErrorCard />);
    expect(screen.getByText(/Could not load product/)).toBeInTheDocument();
  });
});
