import { CustomerController } from './customer.controller';
import { GetCustomerUseCase } from '../../application/use-cases/get-customer.use-case';
import { notFound } from '@org/shared-api';

describe('CustomerController', () => {
  const customer = {
    id: 'c1',
    userId: 'u1',
    name: 'A',
    email: 'a@a.com',
    phone: '1',
    addressLine: 'x',
    city: 'c',
  };
  const req = {
    user: {
      id: 'u1',
      email: 'a@a.com',
      role: 'CUSTOMER' as const,
      customerId: 'c1',
    },
  } as never;

  it('me: initial state and returns customer', async () => {
    const uc = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => false, value: customer }),
    } as unknown as GetCustomerUseCase;
    const controller = new CustomerController(uc);
    expect(uc.execute as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.me(req)).resolves.toEqual(customer);
  });

  it('me: no customerId returns message', async () => {
    const uc = { execute: jest.fn() } as unknown as GetCustomerUseCase;
    const controller = new CustomerController(uc);
    const noCustomerReq = {
      user: {
        id: 'u1',
        email: 'a@a.com',
        role: 'CUSTOMER' as const,
        customerId: null,
      },
    } as never;
    await expect(controller.me(noCustomerReq)).resolves.toEqual({
      message: 'No customer profile',
    });
  });

  it('me: error', async () => {
    const uc = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: notFound('x') }),
    } as unknown as GetCustomerUseCase;
    const controller = new CustomerController(uc);
    await expect(controller.me(req)).rejects.toBeDefined();
  });

  it('get: initial state and returns customer by id', async () => {
    const uc = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => false, value: customer }),
    } as unknown as GetCustomerUseCase;
    const controller = new CustomerController(uc);
    expect(uc.execute as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.get('c1', req)).resolves.toEqual(customer);
  });

  it('get: error', async () => {
    const uc = {
      execute: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: notFound('x') }),
    } as unknown as GetCustomerUseCase;
    const controller = new CustomerController(uc);
    await expect(controller.get('c1', req)).rejects.toBeDefined();
  });
});
