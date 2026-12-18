import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PropsWithChildren } from 'react';
import { useProductQuery } from './useProduct';

describe('useProductQuery', () => {
  it('initial state and fetches product', async () => {
    const fetcher = jest.fn().mockResolvedValue({ id: 'p1' });
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    expect(fetcher).not.toHaveBeenCalled(); // initial state
    const { result } = renderHook(() => useProductQuery('p1', fetcher), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetcher).toHaveBeenCalledWith('p1');
    expect(result.current.data).toEqual({ id: 'p1' });
  });

  it('action: handles fetch error', async () => {
    const fetcher = jest.fn().mockRejectedValue(new Error('fail'));
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    expect(fetcher).not.toHaveBeenCalled(); // initial state
    const { result } = renderHook(() => useProductQuery('p1', fetcher), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(fetcher).toHaveBeenCalledWith('p1');
  });
});
