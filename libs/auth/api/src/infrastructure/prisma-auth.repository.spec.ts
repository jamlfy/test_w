import { PrismaAuthRepository } from './prisma-auth.repository';

describe('PrismaAuthRepository', () => {
  const user = {
    id: 'u1',
    email: 'a@a.com',
    passwordHash: 'h',
    name: 'A',
    role: 'CUSTOMER',
    createdAt: new Date(),
    updatedAt: new Date(),
    customer: {
      id: 'c1',
      userId: 'u1',
      name: 'A',
      email: 'a@a.com',
      phone: '1',
      addressLine: 'x',
      city: 'c',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  function makeRepo(
    overrides: { findUnique?: jest.Mock; create?: jest.Mock } = {},
  ) {
    const prisma = {
      user: {
        findUnique: overrides.findUnique ?? jest.fn().mockResolvedValue(user),
        create: overrides.create ?? jest.fn().mockResolvedValue(user),
      },
    };
    return { repo: new PrismaAuthRepository(prisma as never), prisma };
  }

  it('findByEmail: initial state and returns user', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    const result = await repo.findByEmail('a@a.com');
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'a@a.com' },
      include: { customer: true },
    });
    expect(result?.customerId).toBe('c1');
  });

  it('findByEmail: returns null when not found', async () => {
    const { repo } = makeRepo({
      findUnique: jest.fn().mockResolvedValue(null),
    });
    const result = await repo.findByEmail('missing@a.com');
    expect(result).toBeNull();
  });

  it('findById: initial state and returns user', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    const result = await repo.findById('u1');
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
      include: { customer: true },
    });
    expect(result?.id).toBe('u1');
  });

  it('findById: returns null when not found', async () => {
    const { repo } = makeRepo({
      findUnique: jest.fn().mockResolvedValue(null),
    });
    const result = await repo.findById('missing');
    expect(result).toBeNull();
  });

  it('createUser: initial state and creates user with customer', async () => {
    const { repo, prisma } = makeRepo();
    expect(prisma.user.create).not.toHaveBeenCalled();
    const result = await repo.createUser({
      email: 'a@a.com',
      passwordHash: 'h',
      name: 'A',
      role: 'CUSTOMER' as never,
      customer: {
        name: 'A',
        email: 'a@a.com',
        phone: '1',
        addressLine: 'x',
        city: 'c',
      },
    });
    expect(prisma.user.create).toHaveBeenCalled();
    expect(result.email).toBe('a@a.com');
  });

  it('createUser: creates user without customer (maps null customerId)', async () => {
    const userNoCustomer = { ...user, customer: null };
    const { repo, prisma } = makeRepo({
      create: jest.fn().mockResolvedValue(userNoCustomer),
    });
    expect(prisma.user.create).not.toHaveBeenCalled();
    const result = await repo.createUser({
      email: 'a@a.com',
      passwordHash: 'h',
      name: 'A',
      role: 'ADMIN' as never,
    });
    expect(prisma.user.create).toHaveBeenCalled();
    expect(result.customerId).toBeNull();
  });
});
