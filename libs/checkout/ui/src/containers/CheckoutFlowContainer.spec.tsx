import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckoutFlowContainer } from './CheckoutFlowContainer';
import { checkoutReducer } from '../state/checkoutSlice';

jest.mock('@org/shared-ui', () => {
  const rr = jest.requireActual('react-redux');
  return {
    createTransaction: jest.fn(),
    payTransaction: jest.fn(),
    getTransaction: jest.fn(),
    useAppDispatch: () => rr.useDispatch(),
    useAppSelector: rr.useSelector,
  };
});
jest.mock('@org/shared-utils', () => ({
  detectBrand: () => 'VISA',
  luhn: () => true,
  maskCard: (n: string) => `****${n.slice(-4)}`,
  validExpiry: () => true,
  formatCOP: (n: number) => String(n),
}));
jest.mock('../components/PaymentModalView', () => ({
  PaymentModalView: () => <div>PaymentModalView</div>,
}));
jest.mock('../components/SummaryView', () => ({
  SummaryView: () => <div>SummaryView</div>,
}));
jest.mock('../components/ResultView', () => ({
  ResultView: () => <div>ResultView</div>,
}));

const product = {
  id: 'p1',
  name: 'Prod',
  description: 'D',
  priceInCents: 1000,
  currency: 'COP',
  stock: 1,
  imageUrl: null,
};
const config = {
  publicKey: 'pk',
  baseUrl: 'http://x',
  currency: 'COP',
  baseFeeInCents: 100,
  deliveryFeeInCents: 200,
  acceptanceToken: 'a',
  personalAuthToken: 'p',
};
const api = {
  createTransaction: jest.fn(),
  payTransaction: jest.fn(),
  getTransaction: jest.fn().mockReturnValue(new Promise(() => {})),
  getPaymentConfig: jest.fn(),
};

function renderWithStep(step: string) {
  const base = checkoutReducer(undefined, { type: 'unknown' });
  const store = configureStore({
    reducer: {
      checkout: checkoutReducer,
      auth: (s = { token: 't', user: null }) => s,
    },
    preloadedState: {
      checkout: {
        ...base,
        step,
        productId: 'p1',
        txId: 'tx1',
        reference: 'ref1',
        totalInCents: 1500,
        productAmountInCents: 1000,
        baseFeeInCents: 100,
        deliveryFeeInCents: 200,
        resultStatus: 'APPROVED',
        delivery: {
          name: 'Jane',
          email: 'j@j.com',
          phone: '1',
          addressLine: 'St',
          city: 'Bogota',
        },
        cardMeta: { brand: 'VISA', last4: '4242' },
      } as never,
    },
  });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <Provider store={store}>
      <QueryClientProvider client={qc}>
        <CheckoutFlowContainer
          product={product}
          config={config}
          api={api as never}
        />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('CheckoutFlowContainer', () => {
  it('initial state: renders nothing when step is PRODUCT', () => {
    const { container } = renderWithStep('PRODUCT');
    expect(container).toBeEmptyDOMElement();
  });

  it('renders payment modal when step is PAYMENT', () => {
    renderWithStep('PAYMENT');
    expect(screen.getByText('PaymentModalView')).toBeInTheDocument();
  });

  it('renders summary when step is SUMMARY', () => {
    renderWithStep('SUMMARY');
    expect(screen.getByText('SummaryView')).toBeInTheDocument();
  });

  it('renders processing state when step is PROCESSING', () => {
    renderWithStep('PROCESSING');
    expect(screen.getByText('SummaryView')).toBeInTheDocument();
  });

  it('renders result when step is RESULT', () => {
    renderWithStep('RESULT');
    expect(screen.getByText('ResultView')).toBeInTheDocument();
  });
});
