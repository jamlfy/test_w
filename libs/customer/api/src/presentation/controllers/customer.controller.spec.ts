import { CustomerController } from './customer.controller';
import { GetCustomerUseCase } from '../../application/use-cases/get-customer.use-case';

describe('CustomerController', () => {
  const customer = { id: 'c1', userId: 'u1', name: 'A', email: 'a@a.com', phone: '1', addressLine: 'x', city: 'c' };
  const req = { user: { id: 'u1', email: 'a@a.com', role: 'CUSTOMER' as const, customerId: 'c1' } } as never;

  it('me: estado inicial y retorna cliente', async () => {
    const uc = { execute: jest.fn().mockResolvedValue({ isErr: () => false, value: customer }) } as unknown as GetCustomerUseCase;
    const controller = new CustomerController(uc);

    expect((uc.execute as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.me(req);
    expect(uc.execute).toHaveBeenCalledWith('c1', (req as { user: unknown }).user);
    expect(result).toEqual(customer);
  });

  it('get: estado inicial y retorna cliente por id', async () => {
    const uc = { execute: jest.fn().mockResolvedValue({ isErr: () => false, value: customer }) } as unknown as GetCustomerUseCase;
    const controller = new CustomerController(uc);

    expect((uc.execute as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.get('c1', req);
    expect(uc.execute).toHaveBeenCalledWith('c1', (req as { user: unknown }).user);
    expect(result).toEqual(customer);
  });
});
