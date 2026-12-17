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
    // estado inicial
    expect(screen.getByText('Pago y entrega')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
    expect(screen.getByText('VISA')).toBeInTheDocument();
    expect(screen.queryByText('bad')).not.toBeInTheDocument();

    // ejecución
    fireEvent.click(screen.getByRole('button', { name: /Continuar al resumen/i }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('execution: shows error and then returns to success state', () => {
    const { rerender } = render(
      <PaymentModalView delivery={delivery} card={card} cardBrand="" formError={null} submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={jest.fn()} onSubmit={jest.fn()} />
    );
    // estado inicial (éxito/sin error)
    expect(screen.queryByText('bad')).not.toBeInTheDocument();

    // ejecución (error)
    rerender(
      <PaymentModalView delivery={delivery} card={card} cardBrand="" formError="bad" submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={jest.fn()} onSubmit={jest.fn()} />
    );
    expect(screen.getByText('bad')).toBeInTheDocument();

    // retorno a estado inicial (éxito)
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
    // estado inicial
    expect(screen.getByRole('button', { name: '✕' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '✕' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('execution: clicking Volver triggers onClose', () => {
    const onClose = jest.fn();
    render(
      <PaymentModalView delivery={delivery} card={card} cardBrand="VISA" formError={null} submitting={false}
        onDeliveryChange={jest.fn()} onCardChange={jest.fn()} onClose={onClose} onSubmit={jest.fn()} />
    );
    // estado inicial
    expect(screen.getByRole('button', { name: 'Volver' })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
