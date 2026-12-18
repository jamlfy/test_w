import { Module } from '@nestjs/common';
import {
  DynamoDbService,
  EVENT_BUS,
  InMemoryEventBus,
  PrismaService,
} from '@org/shared-api';
import { AuthModule } from '@org/auth-api';
import { CatalogModule } from '@org/catalog-api';
import { DeliveryModule } from '@org/delivery-api';
import { PaymentModule } from '@org/payment-api';
import { CheckoutService } from './application/checkout.service';
import { TRANSACTION_REPOSITORY } from './domain/transaction';
import { DynamoTransactionRepository } from './infrastructure/dynamo-transaction.repository';
import { PrismaTransactionRepository } from './infrastructure/prisma-transaction.repository';
import { CheckoutController } from './presentation/checkout.controller';

const eventBus = new InMemoryEventBus();

@Module({
  imports: [AuthModule, CatalogModule, DeliveryModule, PaymentModule],
  controllers: [CheckoutController],
  providers: [
    PrismaService,
    DynamoDbService,
    CheckoutService,
    {
      provide: TRANSACTION_REPOSITORY,
      useFactory: (prisma: PrismaService, dynamo: DynamoDbService) =>
        process.env.DB_PROVIDER !== 'postgres'
          ? new DynamoTransactionRepository(dynamo)
          : new PrismaTransactionRepository(prisma),
      inject: [PrismaService, DynamoDbService],
    },
    { provide: EVENT_BUS, useValue: eventBus },
  ],
})
export class CheckoutModule {}
