import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type Step = 'PRODUCT' | 'PAYMENT' | 'SUMMARY' | 'PROCESSING' | 'RESULT';

export interface CheckoutUiState {
  step: Step;
  txId: string | null;
  reference: string | null;
  delivery: {
    name: string;
    email: string;
    phone: string;
    addressLine: string;
    city: string;
  };
  cardMeta: { brand: string; last4: string } | null;
  resultStatus: string | null;
  error: string | null;
  idempotencyKey: string | null;
}

export const initialCheckout: CheckoutUiState = {
  step: 'PRODUCT',
  txId: null,
  reference: null,
  delivery: { name: '', email: '', phone: '', addressLine: '', city: '' },
  cardMeta: null,
  resultStatus: null,
  error: null,
  idempotencyKey: null,
};

export const loadCheckout = (): CheckoutUiState => {
  try {
    const raw = localStorage.getItem('checkout_ui');
    if (raw) return { ...initialCheckout, ...JSON.parse(raw) };
  } catch {
    // ignore invalid persisted checkout state
  }
  return initialCheckout;
};

function persistCheckout(state: CheckoutUiState) {
  localStorage.setItem('checkout_ui', JSON.stringify(state));
}

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: loadCheckout(),
  reducers: {
    setStep(state, action: PayloadAction<Step>) {
      state.step = action.payload;
      persistCheckout(state);
    },
    setTx(state, action: PayloadAction<{ txId: string; reference: string }>) {
      state.txId = action.payload.txId;
      state.reference = action.payload.reference;
      persistCheckout(state);
    },
    setDelivery(state, action: PayloadAction<CheckoutUiState['delivery']>) {
      state.delivery = action.payload;
      persistCheckout(state);
    },
    setCardMeta(
      state,
      action: PayloadAction<{ brand: string; last4: string } | null>,
    ) {
      state.cardMeta = action.payload;
      persistCheckout(state);
    },
    setResult(
      state,
      action: PayloadAction<{ status: string | null; error?: string | null }>,
    ) {
      state.resultStatus = action.payload.status;
      state.error = action.payload.error ?? null;
      persistCheckout(state);
    },
    setIdempotencyKey(state, action: PayloadAction<string>) {
      state.idempotencyKey = action.payload;
      persistCheckout(state);
    },
    resetCheckout() {
      localStorage.removeItem('checkout_ui');
      return { ...initialCheckout };
    },
    hydrateCheckout(_state, action: PayloadAction<Partial<CheckoutUiState>>) {
      const next = { ...initialCheckout, ...action.payload };
      persistCheckout(next);
      return next;
    },
  },
});

export const {
  setStep,
  setTx,
  setDelivery,
  setCardMeta,
  setResult,
  setIdempotencyKey,
  resetCheckout,
  hydrateCheckout,
} = checkoutSlice.actions;
export const checkoutReducer = checkoutSlice.reducer;
