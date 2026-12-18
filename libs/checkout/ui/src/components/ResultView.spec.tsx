import { fireEvent, render, screen } from '@testing-library/react';
import { ResultView } from './ResultView';

describe('ResultView', () => {
  it('renders approved result', () => {
    const onBack = jest.fn();
    render(
      <ResultView
        status="APPROVED"
        error={null}
        reference="ref1"
        totalInCents={1000}
        onBack={onBack}
      />,
    );
    expect(screen.getByText('Payment approved')).toBeInTheDocument();
    expect(screen.getByText('ref1')).toBeInTheDocument(); // && reference
    fireEvent.click(screen.getByRole('button', { name: /Back to product/i }));
    expect(onBack).toHaveBeenCalled();
  });

  it('renders declined result with error (|| uses error)', () => {
    render(
      <ResultView
        status="DECLINED"
        error="nope"
        reference="ref2"
        totalInCents={1000}
        onBack={jest.fn()}
      />,
    );
    expect(screen.getByText('Payment declined')).toBeInTheDocument();
    expect(screen.getByText('nope')).toBeInTheDocument();
  });

  it('ternary/||: error status with no error shows fallback message and no reference', () => {
    render(
      <ResultView
        status="ERROR"
        error={null}
        reference={null}
        totalInCents={1000}
        onBack={jest.fn()}
      />,
    );
    expect(screen.getByText('Payment error')).toBeInTheDocument();
    expect(
      screen.getByText(
        'The transaction could not be completed. You can go back to the product and try again.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('ref1')).not.toBeInTheDocument(); // && reference false
  });
});
