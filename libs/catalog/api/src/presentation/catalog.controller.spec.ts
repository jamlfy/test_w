import { CatalogController } from './catalog.controller';
import { GetProductUseCase } from '../application/get-product';
import { ListProductsUseCase } from '../application/list-products';
import { notFound } from '@org/shared-api';

describe('CatalogController', () => {
  const product = {
    id: 'p1',
    name: 'P',
    description: 'Desc',
    priceInCents: 1,
    currency: 'COP',
    stock: 1,
    imageUrl: null,
  };

  it('list: initial state and returns products', async () => {
    const listProducts = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => false, value: [product] }),
    } as unknown as ListProductsUseCase;
    const getProduct = { execute: jest.fn() } as unknown as GetProductUseCase;
    const controller = new CatalogController(listProducts, getProduct);
    expect(listProducts.execute as jest.Mock).not.toHaveBeenCalled();
    const result = await controller.list();
    expect(result).toEqual([product]);
  });

  it('list: propagates error', async () => {
    const listProducts = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: notFound('x') }),
    } as unknown as ListProductsUseCase;
    const getProduct = { execute: jest.fn() } as unknown as GetProductUseCase;
    const controller = new CatalogController(listProducts, getProduct);
    expect(listProducts.execute as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.list()).rejects.toBeDefined();
  });

  it('get: initial state and returns product', async () => {
    const listProducts = {
      execute: jest.fn(),
    } as unknown as ListProductsUseCase;
    const getProduct = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => false, value: product }),
    } as unknown as GetProductUseCase;
    const controller = new CatalogController(listProducts, getProduct);
    expect(getProduct.execute as jest.Mock).not.toHaveBeenCalled();
    const result = await controller.get('p1');
    expect(result).toEqual(product);
  });

  it('get: propagates error', async () => {
    const listProducts = {
      execute: jest.fn(),
    } as unknown as ListProductsUseCase;
    const getProduct = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: notFound('x') }),
    } as unknown as GetProductUseCase;
    const controller = new CatalogController(listProducts, getProduct);
    expect(getProduct.execute as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.get('p1')).rejects.toBeDefined();
  });
});
