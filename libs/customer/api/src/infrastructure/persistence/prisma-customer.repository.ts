import { Injectable } from '@nestjs/common';
import { Customer as PrismaCustomer } from '@prisma/client';
import { PrismaService } from '@org/shared-api';
import { Customer, CustomerRepository } from '../../domain/customer';

function map(c: PrismaCustomer): Customer {
  return {
    id: c.id,
    userId: c.userId,
    name: c.name,
    email: c.email,
    phone: c.phone,
    addressLine: c.addressLine,
    city: c.city,
  };
}

@Injectable()
export class PrismaCustomerRepository implements CustomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Customer | null> {
    const c = await this.prisma.customer.findUnique({ where: { id } });
    return c ? map(c) : null;
  }

  async findByUserId(userId: string): Promise<Customer | null> {
    const c = await this.prisma.customer.findUnique({ where: { userId } });
    return c ? map(c) : null;
  }
}
