import { Module } from '@nestjs/common';
import { PrismaService } from '../../shared/infrastructure/prisma.service';
import { EVENT_BUS } from '../../shared/domain/events';
import { InMemoryEventBus } from '../../shared/infrastructure/in-memory-event-bus';
import { CatalogModule } from '../catalog/catalog.module';
import { PRODUCT_REPOSITORY } from '../catalog/domain/product';
import { PrismaProductRepository } from '../catalog/infrastructure/prisma-product.repository';
import { DeliveryModule } from '../delivery/delivery.module';
import { PaymentModule } from '../payment/payment.module';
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
