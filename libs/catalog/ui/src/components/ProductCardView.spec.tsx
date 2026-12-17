import { fireEvent, render, screen } from '@testing-library/react';
import { ProductCardView } from './ProductCardView';

const product = {
  id: 'p1',
  name: 'Audífonos',
  description: 'Desc',
  priceInCents: 100000,
  stock: 3,
  imageUrl: null,
};

describe('ProductCardView', () => {
  it('renders product and triggers pay', () => {
    const onPay = jest.fn();
    render(<ProductCardView product={product} baseFeeInCents={1000} deliveryFeeInCents={2000} canPay={true} onPay={onPay} />);
    // estado inicial
    expect(screen.getByText('Audífonos')).toBeInTheDocument();
    expect(screen.getByText(/3 disponibles/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pay with credit card/i })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: /Pay with credit card/i }));
    expect(onPay).toHaveBeenCalled();
  });

  it('disables pay when cannot pay', () => {
    render(<ProductCardView product={product} baseFeeInCents={1000} deliveryFeeInCents={2000} canPay={false} onPay={() => undefined} />);
    expect(screen.getByRole('button', { name: /Pay with credit card/i })).toBeDisabled();
  });
});
