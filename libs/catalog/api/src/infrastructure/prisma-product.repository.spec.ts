import { PrismaProductRepository } from './prisma-product.repository';

describe('PrismaProductRepository', () => {
  const product = { id: 'p1', name: 'P', description: 'D', priceInCents: 1, currency: 'COP', stock: 2, imageUrl: null };

  function makeRepo() {
    const prisma = {
      product: {
        findMany: jest.fn().mockResolvedValue([product]),
        findUnique: jest.fn().mockResolvedValue(product),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn().mockResolvedValue(product),
      },
    };
    return { repo: new PrismaProductRepository(prisma as never), prisma };
  }

  it('findAll: estado inicial y retorna productos', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.findMany).not.toHaveBeenCalled();
    const result = await repo.findAll();
    expect(prisma.product.findMany).toHaveBeenCalled();
    expect(result).toEqual([product]);
  });

  it('findById: estado inicial y retorna producto', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.findUnique).not.toHaveBeenCalled();
    const result = await repo.findById('p1');
    expect(prisma.product.findUnique).toHaveBeenCalledWith({ where: { id: 'p1' } });
    expect(result).toEqual(product);
  });

  it('reserveStockAtomic: estado inicial y reserva stock', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
    const result = await repo.reserveStockAtomic('p1', 1);
    expect(prisma.product.updateMany).toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('releaseStockAtomic: estado inicial y libera stock', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.update).not.toHaveBeenCalled();
    await repo.releaseStockAtomic('p1', 1);
    expect(prisma.product.update).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { stock: { increment: 1 } } });
  });
});
