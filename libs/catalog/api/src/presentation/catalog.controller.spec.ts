import { CatalogController } from './catalog.controller';
import { GetProductUseCase } from '../application/get-product';
import { ListProductsUseCase } from '../application/list-products';

describe('CatalogController', () => {
  const product = { id: 'p1', name: 'P', description: 'Desc', priceInCents: 1, currency: 'COP', stock: 1, imageUrl: null };

  it('list: estado inicial y retorna productos', async () => {
    const listProducts = { execute: jest.fn().mockResolvedValue({ isErr: () => false, value: [product] }) } as unknown as ListProductsUseCase;
    const getProduct = { execute: jest.fn() } as unknown as GetProductUseCase;
    const controller = new CatalogController(listProducts, getProduct);

    expect((listProducts.execute as jest.Mock)).not.toHaveBeenCalled(); // estado inicial
    const result = await controller.list();
    expect(listProducts.execute).toHaveBeenCalledTimes(1);
    expect(result).toEqual([product]);
  });

  it('get: estado inicial y retorna producto', async () => {
    const listProducts = { execute: jest.fn() } as unknown as ListProductsUseCase;
    const getProduct = { execute: jest.fn().mockResolvedValue({ isErr: () => false, value: product }) } as unknown as GetProductUseCase;
    const controller = new CatalogController(listProducts, getProduct);

    expect((getProduct.execute as jest.Mock)).not.toHaveBeenCalled(); // estado inicial
    const result = await controller.get('p1');
    expect(getProduct.execute).toHaveBeenCalledWith('p1');
    expect(result).toEqual(product);
  });
});
