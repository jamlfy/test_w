import { GetProductUseCase } from './get-product';
import { ProductRepository } from '../domain/product';

describe('GetProductUseCase', () => {
  const product = {
    id: 'p1',
    name: 'Prod',
    description: 'Desc',
    priceInCents: 1000,
    currency: 'COP',
    stock: 5,
    imageUrl: null,
  };

  it('returns product when found', async () => {
    const repo: ProductRepository = {
      findAll: jest.fn(),
      findById: jest.fn().mockResolvedValue(product),
      reserveStockAtomic: jest.fn(),
      releaseStockAtomic: jest.fn(),
    };
    expect(repo.findById).not.toHaveBeenCalled(); // estado inicial
    const uc = new GetProductUseCase(repo);
    const result = await uc.execute('p1');
    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap().id).toBe('p1');
  });

  it('returns not found error when missing', async () => {
    const repo: ProductRepository = {
      findAll: jest.fn(),
      findById: jest.fn().mockResolvedValue(null),
      reserveStockAtomic: jest.fn(),
      releaseStockAtomic: jest.fn(),
    };
    expect(repo.findById).not.toHaveBeenCalled(); // estado inicial
    const uc = new GetProductUseCase(repo);
    const result = await uc.execute('missing');
    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().code).toBe('NOT_FOUND');
  });
});
