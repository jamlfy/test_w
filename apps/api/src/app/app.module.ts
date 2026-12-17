import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from '@org/shared-api';
import { AuthModule } from '@org/auth-api';
import { CatalogModule } from '@org/catalog-api';
import { CheckoutModule } from '@org/checkout-api';
import { CustomerModule } from '@org/customer-api';
import { DeliveryModule } from '@org/delivery-api';
import { PaymentModule } from '@org/payment-api';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    CatalogModule,
    CustomerModule,
    PaymentModule,
    CheckoutModule,
    DeliveryModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
