import { Module } from '@nestjs/common';
import { DynamoDbService, PrismaService } from '@org/shared-api';
import { GetCustomerUseCase } from './application/use-cases/get-customer.use-case';
import { CUSTOMER_REPOSITORY } from './domain/customer';
import { DynamoCustomerRepository } from './infrastructure/persistence/dynamo-customer.repository';
import { PrismaCustomerRepository } from './infrastructure/persistence/prisma-customer.repository';
import { CustomerController } from './presentation/controllers/customer.controller';

@Module({
  controllers: [CustomerController],
  providers: [
    PrismaService,
    DynamoDbService,
    GetCustomerUseCase,
    {
      provide: CUSTOMER_REPOSITORY,
      useFactory: (prisma: PrismaService, dynamo: DynamoDbService) =>
        process.env.DB_PROVIDER === 'dynamodb'
          ? new DynamoCustomerRepository(dynamo)
          : new PrismaCustomerRepository(prisma),
      inject: [PrismaService, DynamoDbService],
    },
  ],
  exports: [CUSTOMER_REPOSITORY],
})
export class CustomerModule {}
