import { ListProductsUseCase } from './list-products';
import { ProductRepository } from '../domain/product';

describe('ListProductsUseCase', () => {
  it('base: returns all products', async () => {
    const products = [
      {
        id: 'p1',
        name: 'P',
        description: 'D',
        priceInCents: 1,
        currency: 'COP',
        stock: 1,
        imageUrl: null,
      },
    ];
    const repo: ProductRepository = {
      findAll: jest.fn().mockResolvedValue(products),
      findById: jest.fn(),
      reserveStockAtomic: jest.fn(),
      releaseStockAtomic: jest.fn(),
    };
    expect(repo.findAll).not.toHaveBeenCalled(); // initial state
    const uc = new ListProductsUseCase(repo);
    const result = await uc.execute();
    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toHaveLength(1);
  });

  it('execution: returns empty list when there are no products', async () => {
    const repo: ProductRepository = {
      findAll: jest.fn().mockResolvedValue([]),
      findById: jest.fn(),
      reserveStockAtomic: jest.fn(),
      releaseStockAtomic: jest.fn(),
    };
    expect(repo.findAll).not.toHaveBeenCalled(); // initial state
    const uc = new ListProductsUseCase(repo);
    const result = await uc.execute();
    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toHaveLength(0);
  });
});
