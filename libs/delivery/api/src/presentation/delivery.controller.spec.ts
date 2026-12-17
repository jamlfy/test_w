import { DeliveryController } from './delivery.controller';
import { DeliveryRepository } from '../domain/delivery';

describe('DeliveryController', () => {
  const delivery = { id: 'd1', transactionId: 't1', customerId: 'c1', addressLine: 'Calle 1', city: 'Bogota', status: 'PENDING' as const };
  const req = { user: { id: 'u1', email: 'a@a.com', role: 'CUSTOMER' as const, customerId: 'c1' } } as never;

  it('get: estado inicial y retorna delivery', async () => {
    const repo: DeliveryRepository = { findById: jest.fn().mockResolvedValue(delivery), findByTransaction: jest.fn(), createPending: jest.fn(), assignByTransaction: jest.fn(), cancelByTransaction: jest.fn() };
    const controller = new DeliveryController(repo);

    expect(repo.findById).not.toHaveBeenCalled();
    const result = await controller.get('d1', req);
    expect(repo.findById).toHaveBeenCalledWith('d1');
    expect(result).toEqual(delivery);
  });

  it('byTransaction: estado inicial y retorna delivery', async () => {
    const repo: DeliveryRepository = { findById: jest.fn(), findByTransaction: jest.fn().mockResolvedValue(delivery), createPending: jest.fn(), assignByTransaction: jest.fn(), cancelByTransaction: jest.fn() };
    const controller = new DeliveryController(repo);

    expect(repo.findByTransaction).not.toHaveBeenCalled();
    const result = await controller.byTransaction('t1', req);
    expect(repo.findByTransaction).toHaveBeenCalledWith('t1');
    expect(result).toEqual(delivery);
  });
});
