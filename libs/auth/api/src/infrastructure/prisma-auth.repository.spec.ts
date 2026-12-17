import { PrismaAuthRepository } from './prisma-auth.repository';

describe('PrismaAuthRepository', () => {
  const user = { id: 'u1', email: 'a@a.com', passwordHash: 'h', name: 'A', role: 'CUSTOMER', createdAt: new Date(), updatedAt: new Date(), customer: { id: 'c1', userId: 'u1', name: 'A', email: 'a@a.com', phone: '1', addressLine: 'x', city: 'c', createdAt: new Date(), updatedAt: new Date() } };

  function makeRepo() {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(user),
        create: jest.fn().mockResolvedValue(user),
      },
    };
    return { repo: new PrismaAuthRepository(prisma as never), prisma };
  }

  it('findByEmail: estado inicial y retorna usuario', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    const result = await repo.findByEmail('a@a.com');
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'a@a.com' }, include: { customer: true } });
    expect(result?.customerId).toBe('c1');
  });

  it('findById: estado inicial y retorna usuario', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    const result = await repo.findById('u1');
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: 'u1' }, include: { customer: true } });
    expect(result?.id).toBe('u1');
  });

  it('createUser: estado inicial y crea usuario', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.user.create).not.toHaveBeenCalled();
    const result = await repo.createUser({ email: 'a@a.com', passwordHash: 'h', name: 'A', role: 'CUSTOMER' as never, customer: { name: 'A', email: 'a@a.com', phone: '1', addressLine: 'x', city: 'c' } });
    expect(prisma.user.create).toHaveBeenCalled();
    expect(result.email).toBe('a@a.com');
  });
});
