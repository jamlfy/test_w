import { PrismaProductRepository } from './prisma-product.repository';

describe('PrismaProductRepository', () => {
  const product = {
    id: 'p1',
    name: 'P',
    description: 'D',
    priceInCents: 1,
    currency: 'COP',
    stock: 2,
    imageUrl: null,
  };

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

  it('findAll: initial state and returns products', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.findMany).not.toHaveBeenCalled();
    const result = await repo.findAll();
    expect(prisma.product.findMany).toHaveBeenCalled();
    expect(result).toEqual([product]);
  });

  it('findById: initial state and returns product', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.findUnique).not.toHaveBeenCalled();
    const result = await repo.findById('p1');
    expect(prisma.product.findUnique).toHaveBeenCalledWith({
      where: { id: 'p1' },
    });
    expect(result).toEqual(product);
  });

  it('reserveStockAtomic: initial state and reserves stock', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
    const result = await repo.reserveStockAtomic('p1', 1);
    expect(prisma.product.updateMany).toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('releaseStockAtomic: initial state and releases stock', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.product.update).not.toHaveBeenCalled();
    await repo.releaseStockAtomic('p1', 1);
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { stock: { increment: 1 } },
    });
  });

  it('findById: null cuando no existe', async () => {
    const prisma = {
      product: {
        findMany: jest.fn(),
        findUnique: jest.fn().mockResolvedValue(null),
        updateMany: jest.fn(),
        update: jest.fn(),
      },
    };
    const repo = new PrismaProductRepository(prisma as never);
    await expect(repo.findById('x')).resolves.toBeNull();
  });

  it('reserveStockAtomic: false cuando no hay stock', async () => {
    const prisma = {
      product: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        update: jest.fn(),
      },
    };
    const repo = new PrismaProductRepository(prisma as never);
    await expect(repo.reserveStockAtomic('p1', 1)).resolves.toBe(false);
  });
});
