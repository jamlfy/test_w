import { store } from '../store/store';
import {
  api,
  createTransaction,
  getMe,
  getPaymentConfig,
  getProduct,
  getTransaction,
  listProducts,
  login,
  payTransaction,
  register,
} from './client';

jest.mock('../store/store', () => ({
  store: { getState: jest.fn() },
}));

describe('client api', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (global as unknown as { fetch: unknown }).fetch = fetchMock;
    (store.getState as jest.Mock).mockReturnValue({ auth: { token: null } });
  });

  it('initial state and makes request without auth header', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ id: 'p1' }),
    });
    expect(fetchMock).not.toHaveBeenCalled(); // initial state
    const result = await api('/products/p1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(
      (options.headers as Record<string, string>).Authorization,
    ).toBeUndefined();
    expect(result).toEqual({ id: 'p1' });
  });

  it('adds Authorization header when token exists', async () => {
    (store.getState as jest.Mock).mockReturnValue({ auth: { token: 't1' } });
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ ok: true }),
    });
    await api('/auth/me');
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((options.headers as Record<string, string>).Authorization).toBe(
      'Bearer t1',
    );
  });

  it('throws message string when response not ok', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: jest.fn().mockResolvedValue({ message: 'Bad' }),
    });
    await expect(api('/x')).rejects.toThrow('Bad');
  });

  it('throws joined/json message when message is array', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: jest.fn().mockResolvedValue({ message: ['a', 'b'] }),
    });
    await expect(api('/x')).rejects.toThrow('["a","b"]');
  });

  it('throws error field when message missing', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: jest.fn().mockResolvedValue({ error: 'Oops' }),
    });
    await expect(api('/x')).rejects.toThrow('Oops');
  });

  it('falls back to Request failed and handles json parse error', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: jest.fn().mockRejectedValue(new Error('bad json')),
    });
    await expect(api('/x')).rejects.toThrow('Request failed');
  });
});

describe('client endpoint helpers', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (global as unknown as { fetch: unknown }).fetch = fetchMock;
    (store.getState as jest.Mock).mockReturnValue({ auth: { token: null } });
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ ok: true }),
    });
  });

  it('getProduct calls correct endpoint', async () => {
    await getProduct('p1');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/products/p1');
  });

  it('listProducts calls correct endpoint', async () => {
    await listProducts();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/products');
  });

  it('login posts credentials', async () => {
    await login('a@a.com', 'p');
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/login');
    expect(options.method).toBe('POST');
  });

  it('register posts body', async () => {
    await register({ email: 'a@a.com' });
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/register');
    expect(options.method).toBe('POST');
  });

  it('getMe calls auth me', async () => {
    await getMe();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/me');
  });

  it('getPaymentConfig calls payments config', async () => {
    await getPaymentConfig();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/payments/config');
  });

  it('createTransaction posts transaction', async () => {
    await createTransaction({
      productId: 'p1',
      quantity: 1,
      idempotencyKey: 'k1',
      delivery: { addressLine: 'a', city: 'c' },
      customer: { name: 'n', phone: 'p' },
    });
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/transactions');
    expect(options.method).toBe('POST');
  });

  it('payTransaction posts payment', async () => {
    await payTransaction('t1', { cardToken: 'tok', acceptanceToken: 'acc' });
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/transactions/t1/pay');
    expect(options.method).toBe('POST');
  });

  it('getTransaction gets transaction', async () => {
    await getTransaction('t1');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/transactions/t1');
  });
});
