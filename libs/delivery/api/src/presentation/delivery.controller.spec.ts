import { DeliveryController } from './delivery.controller';
import { DeliveryRepository } from '../domain/delivery';

describe('DeliveryController', () => {
  const delivery = {
    id: 'd1',
    transactionId: 't1',
    customerId: 'c1',
    addressLine: 'Calle 1',
    city: 'Bogota',
    status: 'PENDING' as const,
  };
  const req = {
    user: {
      id: 'u1',
      email: 'a@a.com',
      role: 'CUSTOMER' as const,
      customerId: 'c1',
    },
  } as never;
  const otherReq = {
    user: {
      id: 'u2',
      email: 'b@b.com',
      role: 'CUSTOMER' as const,
      customerId: 'c2',
    },
  } as never;

  function repoMock(
    overrides: Partial<DeliveryRepository> = {},
  ): DeliveryRepository {
    return {
      findById: jest.fn().mockResolvedValue(delivery),
      findByTransaction: jest.fn().mockResolvedValue(delivery),
      createPending: jest.fn(),
      assignByTransaction: jest.fn(),
      cancelByTransaction: jest.fn(),
      ...overrides,
    } as unknown as DeliveryRepository;
  }

  it('get: initial state and returns delivery', async () => {
    const repo = repoMock();
    const controller = new DeliveryController(repo);
    expect(repo.findById as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.get('d1', req)).resolves.toEqual(delivery);
  });

  it('get: not found', async () => {
    const controller = new DeliveryController(
      repoMock({ findById: jest.fn().mockResolvedValue(null) }),
    );
    await expect(controller.get('x', req)).rejects.toBeDefined();
  });

  it('get: forbidden', async () => {
    const controller = new DeliveryController(repoMock());
    await expect(controller.get('d1', otherReq)).rejects.toBeDefined();
  });

  it('byTransaction: initial state and returns delivery', async () => {
    const repo = repoMock();
    const controller = new DeliveryController(repo);
    expect(repo.findByTransaction as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.byTransaction('t1', req)).resolves.toEqual(
      delivery,
    );
  });

  it('byTransaction: missing transactionId', async () => {
    const controller = new DeliveryController(repoMock());
    await expect(controller.byTransaction('', req)).rejects.toBeDefined();
  });

  it('byTransaction: not found', async () => {
    const controller = new DeliveryController(
      repoMock({ findByTransaction: jest.fn().mockResolvedValue(null) }),
    );
    await expect(controller.byTransaction('t1', req)).rejects.toBeDefined();
  });

  it('byTransaction: forbidden', async () => {
    const controller = new DeliveryController(repoMock());
    await expect(
      controller.byTransaction('t1', otherReq),
    ).rejects.toBeDefined();
  });
});
