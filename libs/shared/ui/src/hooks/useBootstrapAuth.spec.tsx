import { renderHook } from '@testing-library/react';
import { useBootstrapAuth } from './useBootstrapAuth';
import { useAppSelector } from '../store/store';

jest.mock('../store/store', () => ({
  useAppSelector: jest.fn(),
}));

describe('useBootstrapAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('initial state: returns auth state from store', () => {
    (useAppSelector as unknown as jest.Mock).mockReturnValue({
      token: 't1',
      user: { id: 'u1' },
    });
    const { result } = renderHook(() => useBootstrapAuth());

    expect(result.current.token).toBe('t1');
  });

  it('returns null auth when not logged in', () => {
    (useAppSelector as unknown as jest.Mock).mockReturnValue({
      token: null,
      user: null,
    });
    const { result } = renderHook(() => useBootstrapAuth());

    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
  });
});
