import { GetCustomerUseCase } from './get-customer.use-case';
import { CustomerRepository } from '../../domain/customer';

describe('GetCustomerUseCase', () => {
  const customer = {
    id: 'c1',
    userId: 'u1',
    name: 'A',
    email: 'a@a.com',
    phone: '1',
    addressLine: 'x',
    city: 'c',
  };

  it('customer not found -> not found', async () => {
    const repo: CustomerRepository = {
      findById: jest.fn().mockResolvedValue(null),
      findByUserId: jest.fn(),
    };
    const uc = new GetCustomerUseCase(repo);
    expect(repo.findById).not.toHaveBeenCalled();
    const result = await uc.execute('c1', {
      role: 'CUSTOMER',
      customerId: 'c1',
    });
    expect(result.isErr()).toBe(true);
  });

  it('not owner or admin -> forbidden', async () => {
    const repo: CustomerRepository = {
      findById: jest.fn().mockResolvedValue(customer),
      findByUserId: jest.fn(),
    };
    const uc = new GetCustomerUseCase(repo);
    expect(repo.findById).not.toHaveBeenCalled();
    const result = await uc.execute('c1', {
      role: 'CUSTOMER',
      customerId: 'c2',
    });
    expect(result.isErr()).toBe(true);
  });

  it('success returns customer', async () => {
    const repo: CustomerRepository = {
      findById: jest.fn().mockResolvedValue(customer),
      findByUserId: jest.fn(),
    };
    const uc = new GetCustomerUseCase(repo);
    const result = await uc.execute('c1', {
      role: 'CUSTOMER',
      customerId: 'c1',
    });
    expect(result.isOk()).toBe(true);
  });
});
