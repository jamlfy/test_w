import { store } from '../store/store';

const runtimeBase =
  typeof globalThis !== 'undefined'
    ? (globalThis as { __API_BASE_URL__?: string }).__API_BASE_URL__
    : undefined;
const BASE = (runtimeBase || '/api').replace(/\/$/, '');

export interface Product {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  currency: string;
  stock: number;
  imageUrl: string | null;
}

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  customerId: string | null;
  role?: string;
}
export interface AuthResponse {
  accessToken: string;
  user: AuthUserDto;
}
export interface PaymentConfig {
  publicKey: string;
  baseUrl: string;
  currency: string;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  acceptanceToken: string;
  personalAuthToken: string;
}
export interface TransactionDto {
  id: string;
  reference: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR' | 'VOIDED';
  totalInCents: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  errorMessage: string | null;
}

export interface CreateTransactionInput {
  productId: string;
  quantity: number;
  idempotencyKey: string;
  delivery: { addressLine: string; city: string };
  customer: { name: string; phone: string; email?: string };
}

export interface PayTransactionInput {
  cardToken: string;
  acceptanceToken: string;
  paymentBrand?: string;
  paymentLast4?: string;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = store.getState().auth.token;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errData = data as { message?: string | string[]; error?: string };
    const msg = errData?.message || errData?.error || 'Request failed';
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  return data as T;
}

export const getProduct = (id: string) => api<Product>(`/products/${id}`);
export const listProducts = () => api<Product[]>(`/products`);
export const login = (email: string, password: string) =>
  api<AuthResponse>(`/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
export const register = (body: Record<string, string>) =>
  api<AuthResponse>(`/auth/register`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
export const getMe = () => api<AuthUserDto>(`/auth/me`);
export const getPaymentConfig = () => api<PaymentConfig>(`/payments/config`);
export const createTransaction = (body: CreateTransactionInput) =>
  api<TransactionDto>(`/transactions`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
export const payTransaction = (id: string, body: PayTransactionInput) =>
  api<TransactionDto>(`/transactions/${id}/pay`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
export const getTransaction = (id: string) =>
  api<TransactionDto>(`/transactions/${id}`);
