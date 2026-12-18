import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import { checkoutReducer } from '@org/checkout-ui';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  customerId: string | null;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
}

export const loadAuth = (): AuthState => {
  try {
    const raw = localStorage.getItem('auth');
    if (raw) return JSON.parse(raw) as AuthState;
  } catch {
    // ignore
  }

  return { token: null, user: null };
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

export const { setAuth, logout } = authSlice.actions;

export const store = configureStore({
  reducer: { auth: authSlice.reducer, checkout: checkoutReducer },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
