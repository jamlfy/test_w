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
    render(
      <ProductCardView
        product={product}
        baseFeeInCents={1000}
        deliveryFeeInCents={2000}
        canPay={true}
        onPay={onPay}
      />,
    );
    // initial state
    expect(screen.getByText('Audífonos')).toBeInTheDocument();
    expect(screen.getByText(/3 available/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Pay with credit card/i }),
    ).toBeEnabled();
    expect(
      screen.queryByText('Signing in demo user...'),
    ).not.toBeInTheDocument(); // && false
    fireEvent.click(
      screen.getByRole('button', { name: /Pay with credit card/i }),
    );
    expect(onPay).toHaveBeenCalled();
  });

  it('disables pay when cannot pay (|| !canPay) and shows hint (&&)', () => {
    render(
      <ProductCardView
        product={product}
        baseFeeInCents={1000}
        deliveryFeeInCents={2000}
        canPay={false}
        onPay={() => undefined}
      />,
    );
    expect(
      screen.getByRole('button', { name: /Pay with credit card/i }),
    ).toBeDisabled();
    expect(screen.getByText('Signing in demo user...')).toBeInTheDocument();
  });

  it('ternary: out of stock and no image placeholder', () => {
    render(
      <ProductCardView
        product={{ ...product, stock: 0, imageUrl: null }}
        baseFeeInCents={1000}
        deliveryFeeInCents={2000}
        canPay={true}
        onPay={() => undefined}
      />,
    );
    expect(screen.getByText('Out of stock')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Pay with credit card/i }),
    ).toBeDisabled(); // || stock < 1
    expect(
      document.querySelector('.product-img.placeholder'),
    ).toBeInTheDocument();
  });

  it('ternary: renders image when imageUrl exists', () => {
    render(
      <ProductCardView
        product={{ ...product, imageUrl: 'http://img.test/p.png' }}
        baseFeeInCents={1000}
        deliveryFeeInCents={2000}
        canPay={true}
        onPay={() => undefined}
      />,
    );
    const img = screen.getByRole('img', { name: 'Audífonos' });
    expect(img).toHaveAttribute('src', 'http://img.test/p.png');
  });
});
