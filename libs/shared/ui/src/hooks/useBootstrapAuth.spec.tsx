import { renderHook, waitFor } from '@testing-library/react';
import { useBootstrapAuth } from './useBootstrapAuth';
import { login } from '../api/client';
import { setAuth, useAppDispatch, useAppSelector } from '../store/store';

jest.mock('../api/client', () => ({
  login: jest.fn(),
}));
jest.mock('../store/store', () => ({
  setAuth: jest.fn((payload: unknown) => ({ type: 'auth/setAuth', payload })),
  useAppDispatch: jest.fn(),
  useAppSelector: jest.fn(),
}));

describe('useBootstrapAuth', () => {
  const dispatch = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useAppDispatch as unknown as jest.Mock).mockReturnValue(dispatch);
  });

  it('initial state: when token exists does not login', async () => {
    (useAppSelector as unknown as jest.Mock).mockReturnValue({
      token: 't1',
      user: { id: 'u1' },
    });
    const { result } = renderHook(() => useBootstrapAuth());

    expect(login).not.toHaveBeenCalled(); // initial state / no action
    expect(dispatch).not.toHaveBeenCalled();
    expect(result.current.token).toBe('t1');
  });

  it('action: when no token logs in and dispatches setAuth', async () => {
    (useAppSelector as unknown as jest.Mock).mockReturnValue({
      token: null,
      user: null,
    });
    (login as jest.Mock).mockResolvedValue({
      accessToken: 'tok',
      user: {
        id: 'u1',
        email: 'demo@store.test',
        name: 'Demo',
        customerId: 'c1',
      },
    });

    const { result } = renderHook(() => useBootstrapAuth());

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith('demo@store.test', 'password123'),
    );
    await waitFor(() => expect(dispatch).toHaveBeenCalled());
    expect(setAuth).toHaveBeenCalledWith({
      token: 'tok',
      user: {
        id: 'u1',
        email: 'demo@store.test',
        name: 'Demo',
        customerId: 'c1',
      },
    });
    expect(result.current.token).toBeNull();
  });

  it('action: when login fails it is swallowed (catch)', async () => {
    (useAppSelector as unknown as jest.Mock).mockReturnValue({
      token: null,
      user: null,
    });
    (login as jest.Mock).mockRejectedValue(new Error('network'));

    renderHook(() => useBootstrapAuth());

    await waitFor(() => expect(login).toHaveBeenCalled());
    expect(dispatch).not.toHaveBeenCalled();
  });
});
