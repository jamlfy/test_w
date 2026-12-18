import { Inject, Injectable } from '@nestjs/common';
import { err, ok, Result } from 'neverthrow';
import { DomainError, forbidden, notFound } from '@org/shared-api';
import {
  CUSTOMER_REPOSITORY,
  Customer,
  CustomerRepository,
} from '../../domain/customer';

@Injectable()
export class GetCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY) private readonly repo: CustomerRepository,
  ) {}

  async execute(
    id: string,
    requester: { role: string; customerId: string | null },
  ): Promise<Result<Customer, DomainError>> {
    const customer = await this.repo.findById(id);
    if (!customer) return err(notFound('Customer not found'));
    if (requester.role !== 'ADMIN' && customer.id !== requester.customerId)
      return err(forbidden());
    return ok(customer);
  }
}
