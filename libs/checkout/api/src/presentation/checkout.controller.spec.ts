import { CheckoutController } from './checkout.controller';
import { CheckoutService } from '../application/checkout.service';
import { notFound } from '@org/shared-api';

describe('CheckoutController', () => {
  const req = {
    user: {
      id: 'u1',
      email: 'a@a.com',
      role: 'CUSTOMER' as const,
      customerId: 'c1',
    },
  } as never;
  const tx = { id: 't1', reference: 'ref', status: 'PENDING' };

  it('create: initial state and creates transaction', async () => {
    const checkout = {
      createPending: jest
        .fn()
        .mockResolvedValue({ isErr: () => false, value: tx }),
    } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    const body = {
      productId: 'p1',
      quantity: 1,
      idempotencyKey: 'k1',
      delivery: { addressLine: 'Calle 1', city: 'Bogota' },
      customer: { name: 'A', phone: '1' },
    };
    expect(checkout.createPending as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.create(body, req)).resolves.toEqual(tx);
  });

  it('create: error', async () => {
    const checkout = {
      createPending: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: notFound('x') }),
    } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    const body = {
      productId: 'p1',
      quantity: 1,
      idempotencyKey: 'k1',
      delivery: { addressLine: 'Calle 1', city: 'Bogota' },
      customer: { name: 'A', phone: '1' },
    };
    await expect(controller.create(body, req)).rejects.toBeDefined();
  });

  it('pay: initial state and processes payment', async () => {
    const checkout = {
      processPayment: jest
        .fn()
        .mockResolvedValue({
          isErr: () => false,
          value: { ...tx, status: 'APPROVED' },
        }),
    } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    expect(checkout.processPayment as jest.Mock).not.toHaveBeenCalled();
    await expect(
      controller.pay('t1', { cardToken: 'tok', acceptanceToken: 'acc' }, req),
    ).resolves.toEqual({ ...tx, status: 'APPROVED' });
  });

  it('pay: error', async () => {
    const checkout = {
      processPayment: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: notFound('x') }),
    } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    await expect(
      controller.pay('t1', { cardToken: 'tok', acceptanceToken: 'acc' }, req),
    ).rejects.toBeDefined();
  });

  it('get: initial state and returns transaction', async () => {
    const checkout = {
      getById: jest.fn().mockResolvedValue({ isErr: () => false, value: tx }),
    } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    expect(checkout.getById as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.get('t1', req)).resolves.toEqual(tx);
  });

  it('get: error', async () => {
    const checkout = {
      getById: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: notFound('x') }),
    } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    await expect(controller.get('t1', req)).rejects.toBeDefined();
  });
});
