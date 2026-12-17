import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';

type Step = 'PRODUCT' | 'PAYMENT' | 'SUMMARY' | 'PROCESSING' | 'RESULT';

interface AuthState {
  token: string | null;
  user: { id: string; name: string; email: string; customerId: string | null } | null;
}

interface CheckoutUiState {
  step: Step;
  txId: string | null;
  reference: string | null;
  delivery: { name: string; email: string; phone: string; addressLine: string; city: string };
  cardMeta: { brand: string; last4: string } | null;
  resultStatus: string | null;
  error: string | null;
  idempotencyKey: string | null;
}

const loadAuth = (): AuthState => {
  try {
    const raw = localStorage.getItem('auth');
    if (raw) return JSON.parse(raw);
  } catch {}
  return { token: null, user: null };
};

const initialCheckout: CheckoutUiState = {
  step: 'PRODUCT',
  txId: null,
  reference: null,
  delivery: { name: '', email: '', phone: '', addressLine: '', city: '' },
  cardMeta: null,
  resultStatus: null,
  error: null,
  idempotencyKey: null,
};

const loadCheckout = (): CheckoutUiState => {
  try {
    const raw = localStorage.getItem('checkout_ui');
    if (raw) return { ...initialCheckout, ...JSON.parse(raw) };
  } catch {}
  return initialCheckout;
};

const authSlice = createSlice({
  name: 'auth',
  initialState: loadAuth(),
  reducers: {
    setAuth(state, action: PayloadAction<AuthState>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      localStorage.setItem('auth', JSON.stringify(state));
    },
    logout(state) {
      state.token = null;
      state.user = null;
      localStorage.removeItem('auth');
    },
  },
});

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: loadCheckout(),
  reducers: {
    setStep(state, action: PayloadAction<Step>) { state.step = action.payload; persistCheckout(state); },
    setTx(state, action: PayloadAction<{ txId: string; reference: string }>) {
      state.txId = action.payload.txId; state.reference = action.payload.reference; persistCheckout(state);
    },
    setDelivery(state, action: PayloadAction<CheckoutUiState['delivery']>) { state.delivery = action.payload; persistCheckout(state); },
    setCardMeta(state, action: PayloadAction<{ brand: string; last4: string } | null>) { state.cardMeta = action.payload; persistCheckout(state); },
    setResult(state, action: PayloadAction<{ status: string | null; error?: string | null }>) {
      state.resultStatus = action.payload.status; state.error = action.payload.error ?? null; persistCheckout(state);
    },
    setIdempotencyKey(state, action: PayloadAction<string>) { state.idempotencyKey = action.payload; persistCheckout(state); },
    resetCheckout() {
      localStorage.removeItem('checkout_ui');
      return { ...initialCheckout };
    },
    hydrateCheckout(_state, action: PayloadAction<Partial<CheckoutUiState>>) {
      const next = { ...initialCheckout, ...action.payload };
      persistCheckout(next);
      return next;
    }
  },
});

function persistCheckout(state: CheckoutUiState) {
  const safe = { ...state }; // no PAN/CVV ever stored
  localStorage.setItem('checkout_ui', JSON.stringify(safe));
}

export const { setAuth, logout } = authSlice.actions;
export const { setStep, setTx, setDelivery, setCardMeta, setResult, setIdempotencyKey, resetCheckout, hydrateCheckout } = checkoutSlice.actions;

export const store = configureStore({
  reducer: { auth: authSlice.reducer, checkout: checkoutSlice.reducer },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
