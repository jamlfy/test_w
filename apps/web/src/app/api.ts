import { store } from './store';

const BASE = import.meta.env.VITE_API_URL || '/api';

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = store.getState().auth.token;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.message || data?.error || 'Request failed';
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  return data as T;
}

export const getProduct = (id: string) => api<any>(`/products/${id}`);
export const listProducts = () => api<any[]>(`/products`);
export const login = (email: string, password: string) =>
  api<any>(`/auth/login`, { method: 'POST', body: JSON.stringify({ email, password }) });
export const register = (body: any) => api<any>(`/auth/register`, { method: 'POST', body: JSON.stringify(body) });
export const getMe = () => api<any>(`/auth/me`);
export const getPaymentConfig = () => api<any>(`/payments/config`);
export const createTransaction = (body: any) =>
  api<any>(`/transactions`, { method: 'POST', body: JSON.stringify(body) });
export const payTransaction = (id: string, body: any) =>
  api<any>(`/transactions/${id}/pay`, { method: 'POST', body: JSON.stringify(body) });
export const getTransaction = (id: string) => api<any>(`/transactions/${id}`);
