import { fireEvent, render, screen } from '@testing-library/react';
import { ResultView } from './ResultView';

describe('ResultView', () => {
  it('renders approved result', () => {
    const onBack = jest.fn();
    render(<ResultView status="APPROVED" error={null} reference="ref1" totalInCents={1000} onBack={onBack} />);
    expect(screen.getByText('Payment approved')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to product/i }));
    expect(onBack).toHaveBeenCalled();
  });

  it('renders declined result', () => {
    render(<ResultView status="DECLINED" error="nope" reference="ref2" totalInCents={1000} onBack={jest.fn()} />);
    expect(screen.getByText('Payment declined')).toBeInTheDocument();
    expect(screen.getByText('nope')).toBeInTheDocument();
  });
});
