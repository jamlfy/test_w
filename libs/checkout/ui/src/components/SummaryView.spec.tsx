import { fireEvent, render, screen } from '@testing-library/react';
import { SummaryView } from './SummaryView';

const delivery = { name: 'Jane', email: 'j@j.com', phone: '123', addressLine: 'Calle 1', city: 'Bogota' };

describe('SummaryView', () => {
  it('base: renders summary and can pay', () => {
    render(
      <SummaryView
        productName="Prod" productAmountInCents={1000} baseFeeInCents={100} deliveryFeeInCents={200} totalInCents={1300}
        delivery={delivery} cardMeta={{ brand: 'VISA', last4: '4242' }} reference="ref1" processing={false} error={null} canPay={true}
        onBack={jest.fn()} onPay={jest.fn()}
      />
    );
    expect(screen.getByText('Confirm your purchase')).toBeInTheDocument();
    expect(screen.getByText(/VISA/)).toBeInTheDocument();
  });

  it('execution: triggers pay action', () => {
    const onPay = jest.fn();
    render(
      <SummaryView
        productName="Prod" productAmountInCents={1000} baseFeeInCents={100} deliveryFeeInCents={200} totalInCents={1300}
        delivery={delivery} cardMeta={{ brand: 'VISA', last4: '4242' }} reference="ref1" processing={false} error={null} canPay={true}
        onBack={jest.fn()} onPay={onPay}
      />
    );
    // initial state
    expect(screen.getByRole('button', { name: /Pay now/i })).toBeEnabled();
    expect(onPay).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Pay now/i }));
    expect(onPay).toHaveBeenCalledTimes(1);
  });

  it('returns to disabled state when processing', () => {
    render(
      <SummaryView
        productName="Prod" productAmountInCents={1000} baseFeeInCents={100} deliveryFeeInCents={200} totalInCents={1300}
        delivery={delivery} cardMeta={{ brand: 'VISA', last4: '4242' }} reference="ref1" processing={true} error={null} canPay={true}
        onBack={jest.fn()} onPay={jest.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /Processing payment/i })).toBeDisabled();
  });

  it('execution: clicking Back triggers onBack', () => {
    const onBack = jest.fn();
    render(
      <SummaryView
        productName="Prod" productAmountInCents={1000} baseFeeInCents={100} deliveryFeeInCents={200} totalInCents={1300}
        delivery={delivery} cardMeta={{ brand: 'VISA', last4: '4242' }} reference="ref1" processing={false} error={null} canPay={true}
        onBack={onBack} onPay={jest.fn()}
      />
    );
    // initial state
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled();
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
