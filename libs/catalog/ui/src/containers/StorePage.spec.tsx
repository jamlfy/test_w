import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { StorePage } from './StorePage';
import { getPaymentConfig, listProducts } from '@org/shared-ui';

const dispatchMock = jest.fn();
let authState: {
  token: string | null;
  user: {
    id: string;
    email: string;
    name: string;
    customerId: string | null;
  } | null;
} = {
  token: 't',
  user: { id: 'u1', email: 'demo@store.test', name: 'Demo', customerId: 'c1' },
};

jest.mock('@org/shared-ui', () => {
  const actual = jest.requireActual('@org/shared-ui');
  return {
    ...actual,
    useBootstrapAuth: () => authState,
    useAppDispatch: () => dispatchMock,
    listProducts: jest.fn(),
    getPaymentConfig: jest.fn(),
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
  const store = configureStore({
    reducer: { checkout: (s = { step: 'PRODUCT' }) => s, auth: (s = {}) => s },
  });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <Provider store={store}>
      <QueryClientProvider client={qc}>
        <StorePage />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('StorePage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authState = {
      token: 't',
      user: {
        id: 'u1',
        email: 'demo@store.test',
        name: 'Demo',
        customerId: 'c1',
      },
    };
    (listProducts as jest.Mock).mockResolvedValue([
      {
        id: 'prod_demo_001',
        name: 'Prod',
        description: 'Desc',
        priceInCents: 1000,
        currency: 'COP',
        stock: 2,
        imageUrl: null,
      },
    ]);
    (getPaymentConfig as jest.Mock).mockResolvedValue({
      publicKey: 'pk',
      baseUrl: 'http://x',
      currency: 'COP',
      baseFeeInCents: 100,
      deliveryFeeInCents: 200,
      acceptanceToken: 'a',
      personalAuthToken: 'p',
    });
  });

  it('initial state: renders product page', async () => {
    renderPage();
    expect(await screen.findByText('Prod')).toBeInTheDocument();
    expect(screen.getByTestId('checkout-flow')).toBeInTheDocument();
  });

  it('action: clicking pay dispatches checkout step', async () => {
    renderPage();
    const btn = await screen.findByRole('button', {
      name: /Pay with credit card/i,
    });
    expect(btn).toBeEnabled(); // initial state
    expect(dispatchMock).not.toHaveBeenCalled();
    fireEvent.click(btn);
    expect(dispatchMock).toHaveBeenCalled();
  });

  it('&&: shows loading state while product is loading', () => {
    (listProducts as jest.Mock).mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByText('Loading product...')).toBeInTheDocument();
  });

  it('&&: shows error state when product fails', async () => {
    (listProducts as jest.Mock).mockRejectedValue(new Error('fail'));
    renderPage();
    expect(
      await screen.findByText('Could not load product. Check API/DB.'),
    ).toBeInTheDocument();
  });

  it('??: uses default fees when config is null/missing', async () => {
    (getPaymentConfig as jest.Mock).mockResolvedValue(null);
    renderPage();
    expect(await screen.findByText('Prod')).toBeInTheDocument();
    // defaults 500000 and 900000 are passed to ProductCardView; just ensure render didn't crash
    expect(screen.getByTestId('checkout-flow')).toBeInTheDocument();
  });

  it('?. and ??: renders with no user email (null fallback)', async () => {
    authState = { token: null, user: null };
    renderPage();
    expect(await screen.findByText('Connecting...')).toBeInTheDocument();
  });
});
