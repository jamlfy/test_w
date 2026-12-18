import { PrismaTransactionRepository } from './prisma-transaction.repository';

describe('PrismaTransactionRepository', () => {
  const tx = {
    id: 't1',
    reference: 'ref1',
    productId: 'p1',
    customerId: 'c1',
    quantity: 1,
    productAmountInCents: 100,
    baseFeeInCents: 10,
    deliveryFeeInCents: 20,
    totalInCents: 130,
    status: 'PENDING',
    wompiTransactionId: null,
    wompiStatus: null,
    paymentBrand: null,
    paymentLast4: null,
    idempotencyKey: 'k1',
    errorMessage: null,
    createdAt: new Date(),
  };

  function makeRepo() {
    const prisma = {
      transaction: {
        findUnique: jest.fn().mockResolvedValue(tx),
        create: jest.fn().mockResolvedValue(tx),
        update: jest.fn().mockResolvedValue({ ...tx, status: 'APPROVED' }),
      },
    };
    return { repo: new PrismaTransactionRepository(prisma as never), prisma };
  }

  it('findById: initial state and returns tx', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.transaction.findUnique).not.toHaveBeenCalled();
    const result = await repo.findById('t1');
    expect(prisma.transaction.findUnique).toHaveBeenCalledWith({
      where: { id: 't1' },
    });
    expect(result?.id).toBe('t1');
  });

  it('findByIdempotencyKey: initial state and returns tx', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.transaction.findUnique).not.toHaveBeenCalled();
    const result = await repo.findByIdempotencyKey('k1');
    expect(prisma.transaction.findUnique).toHaveBeenCalledWith({
      where: { idempotencyKey: 'k1' },
    });
    expect(result?.id).toBe('t1');
  });

  it('findByReference: initial state and returns tx', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.transaction.findUnique).not.toHaveBeenCalled();
    const result = await repo.findByReference('ref1');
    expect(prisma.transaction.findUnique).toHaveBeenCalledWith({
      where: { reference: 'ref1' },
    });
    expect(result?.id).toBe('t1');
  });

  it('createPending: initial state and creates tx', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.transaction.create).not.toHaveBeenCalled();
    const result = await repo.createPending({
      reference: 'ref1',
      productId: 'p1',
      customerId: 'c1',
      quantity: 1,
      productAmountInCents: 100,
      baseFeeInCents: 10,
      deliveryFeeInCents: 20,
      totalInCents: 130,
      idempotencyKey: 'k1',
      delivery: { addressLine: 'Calle 1', city: 'Bogota' },
      customerName: 'A',
      customerEmail: 'a@a.com',
      customerPhone: '1',
    });
    expect(prisma.transaction.create).toHaveBeenCalled();
    expect(result.status).toBe('PENDING');
  });

  it('updateResult: initial state and updates tx', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.transaction.update).not.toHaveBeenCalled();
    const result = await repo.updateResult('t1', { status: 'APPROVED' });
    expect(prisma.transaction.update).toHaveBeenCalled();
    expect(result.status).toBe('APPROVED');
  });
});
