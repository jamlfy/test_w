import { CheckoutController } from './checkout.controller';
import { CheckoutService } from '../application/checkout.service';

describe('CheckoutController', () => {
  const req = { user: { id: 'u1', email: 'a@a.com', role: 'CUSTOMER' as const, customerId: 'c1' } } as never;
  const tx = { id: 't1', reference: 'ref', status: 'PENDING' };

  it('create: estado inicial y crea transacción', async () => {
    const checkout = { createPending: jest.fn().mockResolvedValue({ isErr: () => false, value: tx }) } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    const body = { productId: 'p1', quantity: 1, idempotencyKey: 'k1', delivery: { addressLine: 'Calle 1', city: 'Bogota' }, customer: { name: 'A', phone: '1' } };

    expect((checkout.createPending as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.create(body, req);
    expect(checkout.createPending).toHaveBeenCalled();
    expect(result).toEqual(tx);
  });

  it('pay: estado inicial y procesa pago', async () => {
    const checkout = { processPayment: jest.fn().mockResolvedValue({ isErr: () => false, value: { ...tx, status: 'APPROVED' } }) } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);
    const body = { cardToken: 'tok', acceptanceToken: 'acc' };

    expect((checkout.processPayment as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.pay('t1', body, req);
    expect(checkout.processPayment).toHaveBeenCalledWith(expect.objectContaining({ transactionId: 't1', cardToken: 'tok' }));
    expect(result).toEqual({ ...tx, status: 'APPROVED' });
  });

  it('get: estado inicial y retorna transacción', async () => {
    const checkout = { getById: jest.fn().mockResolvedValue({ isErr: () => false, value: tx }) } as unknown as CheckoutService;
    const controller = new CheckoutController(checkout);

    expect((checkout.getById as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.get('t1', req);
    expect(checkout.getById).toHaveBeenCalledWith('t1', (req as { user: unknown }).user);
    expect(result).toEqual(tx);
  });
});
