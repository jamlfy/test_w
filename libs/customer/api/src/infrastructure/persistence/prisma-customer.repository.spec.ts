import { PrismaCustomerRepository } from './prisma-customer.repository';

describe('PrismaCustomerRepository', () => {
  const customer = {
    id: 'c1',
    userId: 'u1',
    name: 'A',
    email: 'a@a.com',
    phone: '1',
    addressLine: 'x',
    city: 'c',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  function makeRepo() {
    const prisma = {
      customer: { findUnique: jest.fn().mockResolvedValue(customer) },
    };
    return { repo: new PrismaCustomerRepository(prisma as never), prisma };
  }

  it('findById: initial state and returns customer', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.customer.findUnique).not.toHaveBeenCalled();
    const result = await repo.findById('c1');
    expect(prisma.customer.findUnique).toHaveBeenCalledWith({
      where: { id: 'c1' },
    });
    expect(result?.id).toBe('c1');
  });

  it('findByUserId: initial state and returns customer', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.customer.findUnique).not.toHaveBeenCalled();
    const result = await repo.findByUserId('u1');
    expect(prisma.customer.findUnique).toHaveBeenCalledWith({
      where: { userId: 'u1' },
    });
    expect(result?.userId).toBe('u1');
  });
});
