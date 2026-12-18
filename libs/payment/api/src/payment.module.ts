import { Module } from '@nestjs/common';
import { PAYMENT_GATEWAY } from './domain/payment-gateway';
import { WompiAdapter } from './infrastructure/wompi.adapter';
import { PaymentsController } from './presentation/payments.controller';

@Module({
  controllers: [PaymentsController],
  providers: [
    WompiAdapter,
    { provide: PAYMENT_GATEWAY, useExisting: WompiAdapter },
  ],
  exports: [PAYMENT_GATEWAY],
})
export class PaymentModule {}
