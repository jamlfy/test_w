import { fireEvent, render, screen } from '@testing-library/react';
import { PaymentModalView } from './PaymentModalView';

const delivery = {
  name: 'Jane',
  email: 'j@j.com',
  phone: '+57 3001234567',
  addressLine: 'Calle 1',
  city: 'Bogota',
};
const card = {
  number: '4111 1111 1111 1111',
  name: 'JANE',
  exp: '12/29',
  cvc: '123',
};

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

    expect(screen.getByText('Payment and delivery')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
    expect(screen.getByText('VISA')).toBeInTheDocument();
    expect(screen.getByLabelText('Country code')).toHaveValue('+57');
    expect(screen.getByLabelText('Phone number')).toHaveValue('3001234567');
    expect(screen.queryByText('bad')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Continue to summary/i }),
    );
    expect(onSubmit).toHaveBeenCalled();
  });

  it('execution: shows error and then returns to success state', () => {
    const { rerender } = render(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand=""
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={jest.fn()}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );
    expect(screen.queryByText('bad')).not.toBeInTheDocument();

    rerender(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand=""
        formError="bad"
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={jest.fn()}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );
    expect(screen.getByText('bad')).toBeInTheDocument();

    rerender(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand=""
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={jest.fn()}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );
    expect(screen.queryByText('bad')).not.toBeInTheDocument();
  });

  it('execution: clicking close (X) triggers onClose', () => {
    const onClose = jest.fn();
    render(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand="VISA"
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={jest.fn()}
        onClose={onClose}
        onSubmit={jest.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '✕' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('execution: clicking Back triggers onClose', () => {
    const onClose = jest.fn();
    render(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand="VISA"
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={jest.fn()}
        onClose={onClose}
        onSubmit={jest.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ternary: submitting disables and shows loading text', () => {
    render(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand="VISA"
        formError={null}
        submitting={true}
        onDeliveryChange={jest.fn()}
        onCardChange={jest.fn()}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: /Creating transaction/i }),
    ).toBeDisabled();
  });

  it('action: calls onDeliveryChange and onCardChange when typing', () => {
    const onDeliveryChange = jest.fn();
    const onCardChange = jest.fn();
    render(
      <PaymentModalView
        delivery={delivery}
        card={card}
        cardBrand="VISA"
        formError={null}
        submitting={false}
        onDeliveryChange={onDeliveryChange}
        onCardChange={onCardChange}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );

    fireEvent.change(screen.getByDisplayValue('Jane'), {
      target: { value: 'John' },
    });
    fireEvent.change(screen.getByDisplayValue('j@j.com'), {
      target: { value: 'a@b.com' },
    });
    fireEvent.change(screen.getByLabelText('Country code'), {
      target: { value: '+1' },
    });
    fireEvent.change(screen.getByLabelText('Phone number'), {
      target: { value: '5551234567' },
    });
    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Cali' },
    });
    fireEvent.change(screen.getByDisplayValue('Calle 1'), {
      target: { value: 'Street 2' },
    });

    fireEvent.change(screen.getByDisplayValue('4111 1111 1111 1111'), {
      target: { value: '4242424242424242' },
    });
    fireEvent.change(screen.getByDisplayValue('JANE'), {
      target: { value: 'JOHN' },
    });
    fireEvent.change(screen.getByLabelText('Expiry month'), {
      target: { value: '01' },
    });
    fireEvent.change(screen.getByLabelText('Expiry year'), {
      target: { value: '30' },
    });
    fireEvent.change(screen.getByPlaceholderText('123'), {
      target: { value: '999' },
    });

    expect(onDeliveryChange).toHaveBeenCalled();
    expect(onCardChange).toHaveBeenCalled();
  });

  it('formats card number in groups of 4 and limits cvc to 4 digits', () => {
    const onCardChange = jest.fn();
    render(
      <PaymentModalView
        delivery={delivery}
        card={{ ...card, number: '', cvc: '' }}
        cardBrand=""
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={onCardChange}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText('4242 4242 4242 4242'), {
      target: { value: '4242424242424242' },
    });
    expect(onCardChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ number: '4242 4242 4242 4242' }),
    );

    fireEvent.change(screen.getByPlaceholderText('123'), {
      target: { value: '12345' },
    });
    expect(onCardChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ cvc: '1234' }),
    );
  });

  it('composes expiry as MM/YY from month and year inputs', () => {
    const onCardChange = jest.fn();
    render(
      <PaymentModalView
        delivery={delivery}
        card={{ ...card, exp: '' }}
        cardBrand=""
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={onCardChange}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Expiry month'), {
      target: { value: '12' },
    });
    expect(onCardChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ exp: '12/' }),
    );

    render(
      <PaymentModalView
        delivery={delivery}
        card={{ ...card, exp: '12/' }}
        cardBrand=""
        formError={null}
        submitting={false}
        onDeliveryChange={jest.fn()}
        onCardChange={onCardChange}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );
    fireEvent.change(screen.getAllByLabelText('Expiry year')[1], {
      target: { value: '29' },
    });
    expect(onCardChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ exp: '12/29' }),
    );
  });
});
