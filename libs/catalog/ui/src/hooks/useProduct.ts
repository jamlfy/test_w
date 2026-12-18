import { useQuery } from '@tanstack/react-query';

export function useProductQuery<T>(
  productId: string,
  fetcher: (id: string) => Promise<T>,
) {
  return useQuery({
    queryKey: ['product', productId],
    queryFn: () => fetcher(productId),
  });
}
