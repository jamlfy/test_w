import { fireEvent, render, screen } from '@testing-library/react';
import { PaymentModalView } from './PaymentModalView';

const delivery = { name: 'Jane', email: 'j@j.com', phone: '123', addressLine: 'Calle 1', city: 'Bogota' };
const card = { number: '4111', name: 'JANE', exp: '12/29', cvc: '123' };

describe('PaymentModalView', () => {
  it('base: renders form and submits (success path)', () => {
    const onSubmit = jest.fn();
    render(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand="VISA"
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={jest.fn()}
        onClose={jest.fn()}
        onSubmit={onSubmit}
      />,
    );
    // initial state
    expect(screen.getByText('Payment and delivery')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
    expect(screen.getByText('VISA')).toBeInTheDocument();
    expect(screen.queryByText('bad')).not.toBeInTheDocument();

    // action
    fireEvent.click(screen.getByRole('button', { name: /Continue to summary/i }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('execution: shows error and then returns to success state', () => {
    const { rerender } = render(
      <PaymentModalView delivery={delivery} card={card} cardBrand="" formError={null} submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={jest.fn()} onSubmit={jest.fn()} />
    );
    // initial state (success/no error)
    expect(screen.queryByText('bad')).not.toBeInTheDocument();

    // action (error)
    rerender(
      <PaymentModalView delivery={delivery} card={card} cardBrand="" formError="bad" submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={jest.fn()} onSubmit={jest.fn()} />
    );
    expect(screen.getByText('bad')).toBeInTheDocument();

    // returns to initial state (success)
    rerender(
      <PaymentModalView delivery={delivery} card={card} cardBrand="" formError={null} submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={jest.fn()} onSubmit={jest.fn()} />
    );
    expect(screen.queryByText('bad')).not.toBeInTheDocument();
  });

  it('execution: clicking close (X) triggers onClose', () => {
    const onClose = jest.fn();
    render(
      <PaymentModalView delivery={delivery} card={card} cardBrand="VISA" formError={null} submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={onClose} onSubmit={jest.fn()} />
    );
    // initial state
    expect(screen.getByRole('button', { name: '✕' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '✕' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('execution: clicking Back triggers onClose', () => {
    const onClose = jest.fn();
    render(
      <PaymentModalView delivery={delivery} card={card} cardBrand="VISA" formError={null} submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={onClose} onSubmit={jest.fn()} />
    );
    // initial state
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ternary: submitting disables and shows loading text', () => {
    render(
      <PaymentModalView delivery={delivery} card={card} cardBrand="VISA" formError={null} submitting={true}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={jest.fn()} onSubmit={jest.fn()} />
    );
    expect(screen.getByRole('button', { name: /Creating transaction/i })).toBeDisabled();
  });

  it('action: calls onDeliveryChange and onCardChange when typing', () => {
    const onDeliveryChange = jest.fn();
    const onCardChange = jest.fn();
    render(
      <PaymentModalView delivery={delivery} card={card} cardBrand="VISA" formError={null} submitting={false}
        onDeliveryChange={onDeliveryChange} onCardChange={onCardChange} onClose={jest.fn()} onSubmit={jest.fn()} />
    );

    fireEvent.change(screen.getByDisplayValue('Jane'), { target: { value: 'John' } });
    fireEvent.change(screen.getByDisplayValue('j@j.com'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByPlaceholderText('+573001234567'), { target: { value: '555' } });
    fireEvent.change(screen.getByDisplayValue('Bogota'), { target: { value: 'Cali' } });
    fireEvent.change(screen.getByDisplayValue('Calle 1'), { target: { value: 'Street 2' } });

    fireEvent.change(screen.getByDisplayValue('4111'), { target: { value: '4242 4242' } });
    fireEvent.change(screen.getByDisplayValue('JANE'), { target: { value: 'JOHN' } });
    fireEvent.change(screen.getByDisplayValue('12/29'), { target: { value: '01/30' } });
    fireEvent.change(screen.getByPlaceholderText('123'), { target: { value: '999' } });

    expect(onDeliveryChange).toHaveBeenCalled();
    expect(onCardChange).toHaveBeenCalled();
  });
});
