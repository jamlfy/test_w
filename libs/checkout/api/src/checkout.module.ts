import { Module } from '@nestjs/common';
import { EVENT_BUS, InMemoryEventBus, PrismaService } from '@org/shared-api';
import { CatalogModule, PRODUCT_REPOSITORY, PrismaProductRepository } from '@org/catalog-api';
import { DeliveryModule } from '@org/delivery-api';
import { PaymentModule } from '@org/payment-api';
import { CheckoutService } from './application/checkout.service';
import { TRANSACTION_REPOSITORY } from './domain/transaction';
import { PrismaTransactionRepository } from './infrastructure/prisma-transaction.repository';
import { CheckoutController } from './presentation/checkout.controller';

const eventBus = new InMemoryEventBus();

@Module({
  imports: [CatalogModule, DeliveryModule, PaymentModule],
  controllers: [CheckoutController],
  providers: [
    PrismaService,
    CheckoutService,
    PrismaTransactionRepository,
    PrismaProductRepository,
    { provide: TRANSACTION_REPOSITORY, useExisting: PrismaTransactionRepository },
    { provide: PRODUCT_REPOSITORY, useExisting: PrismaProductRepository },
    { provide: EVENT_BUS, useValue: eventBus },
  ],
})
export class CheckoutModule {}
