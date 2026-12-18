import { PrismaDeliveryRepository } from './prisma-delivery.repository';

describe('PrismaDeliveryRepository', () => {
  const d = {
    id: 'd1',
    transactionId: 't1',
    customerId: 'c1',
    addressLine: 'Calle 1',
    city: 'Bogota',
    status: 'PENDING',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  function makeRepo() {
    const prisma = {
      delivery: {
        upsert: jest.fn().mockResolvedValue(d),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUnique: jest.fn().mockResolvedValue(d),
      },
    };
    return { repo: new PrismaDeliveryRepository(prisma as never), prisma };
  }

  it('createPending: initial state and creates delivery', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.delivery.upsert).not.toHaveBeenCalled();
    const result = await repo.createPending({
      transactionId: 't1',
      customerId: 'c1',
      addressLine: 'Calle 1',
      city: 'Bogota',
    });
    expect(prisma.delivery.upsert).toHaveBeenCalled();
    expect(result.status).toBe('PENDING');
  });

  it('assignByTransaction: initial state and assigns', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.delivery.updateMany).not.toHaveBeenCalled();
    await repo.assignByTransaction('t1');
    expect(prisma.delivery.updateMany).toHaveBeenCalledWith({
      where: { transactionId: 't1' },
      data: { status: 'ASSIGNED' },
    });
  });

  it('cancelByTransaction: initial state and cancels', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.delivery.updateMany).not.toHaveBeenCalled();
    await repo.cancelByTransaction('t1');
    expect(prisma.delivery.updateMany).toHaveBeenCalledWith({
      where: { transactionId: 't1' },
      data: { status: 'CANCELLED' },
    });
  });

  it('findById: initial state and returns delivery', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.delivery.findUnique).not.toHaveBeenCalled();
    const result = await repo.findById('d1');
    expect(prisma.delivery.findUnique).toHaveBeenCalledWith({
      where: { id: 'd1' },
    });
    expect(result?.id).toBe('d1');
  });

  it('findByTransaction: initial state and returns delivery', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.delivery.findUnique).not.toHaveBeenCalled();
    const result = await repo.findByTransaction('t1');
    expect(prisma.delivery.findUnique).toHaveBeenCalledWith({
      where: { transactionId: 't1' },
    });
    expect(result?.transactionId).toBe('t1');
  });
});
