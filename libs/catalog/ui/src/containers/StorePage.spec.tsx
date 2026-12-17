import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { StorePage } from './StorePage';

const dispatchMock = jest.fn();

jest.mock('@org/shared-ui', () => {
  const actual = jest.requireActual('@org/shared-ui');
  return {
    ...actual,
    useBootstrapAuth: () => ({ token: 't', user: { id: 'u1', email: 'demo@store.test', name: 'Demo', customerId: 'c1' } }),
    useAppDispatch: () => dispatchMock,
    getProduct: jest.fn().mockResolvedValue({ id: 'prod_demo_001', name: 'Prod', description: 'Desc', priceInCents: 1000, currency: 'COP', stock: 2, imageUrl: null }),
    getPaymentConfig: jest.fn().mockResolvedValue({ publicKey: 'pk', baseUrl: 'http://x', currency: 'COP', baseFeeInCents: 100, deliveryFeeInCents: 200, acceptanceToken: 'a', personalAuthToken: 'p' }),
    createTransaction: jest.fn(),
    payTransaction: jest.fn(),
    getTransaction: jest.fn(),
  };
});

jest.mock('@org/checkout-ui', () => ({
  CheckoutFlowContainer: () => <div data-testid="checkout-flow" />,
  setStep: (s: string) => ({ type: 'checkout/setStep', payload: s }),
  checkoutReducer: (state = { step: 'PRODUCT' }) => state,
}));

function renderPage() {
  const store = configureStore({ reducer: { checkout: (s = { step: 'PRODUCT' }) => s, auth: (s = {}) => s } });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<Provider store={store}><QueryClientProvider client={qc}><StorePage /></QueryClientProvider></Provider>);
}

describe('StorePage', () => {
  beforeEach(() => dispatchMock.mockClear());

  it('initial state: renders product page', async () => {
    renderPage();
    expect(await screen.findByText('Prod')).toBeInTheDocument();
    expect(screen.getByTestId('checkout-flow')).toBeInTheDocument();
  });

  it('action: clicking pay dispatches checkout step', async () => {
    renderPage();
    const btn = await screen.findByRole('button', { name: /Pay with credit card/i });
    expect(btn).toBeEnabled(); // initial state
    expect(dispatchMock).not.toHaveBeenCalled();
    fireEvent.click(btn);
    expect(dispatchMock).toHaveBeenCalled();
  });
});
