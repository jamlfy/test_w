import { Module } from '@nestjs/common';
import { PrismaService } from '@org/shared-api';
import { GetCustomerUseCase } from './application/use-cases/get-customer.use-case';
import { CUSTOMER_REPOSITORY } from './domain/customer';
import { PrismaCustomerRepository } from './infrastructure/persistence/prisma-customer.repository';
import { CustomerController } from './presentation/controllers/customer.controller';

@Module({
  controllers: [CustomerController],
  providers: [
    PrismaService,
    GetCustomerUseCase,
    PrismaCustomerRepository,
    { provide: CUSTOMER_REPOSITORY, useExisting: PrismaCustomerRepository },
  ],
  exports: [CUSTOMER_REPOSITORY],
})
export class CustomerModule {}
