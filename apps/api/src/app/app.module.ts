import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from '@org/auth-api';
import { CatalogModule } from '@org/catalog-api';
import { CheckoutModule } from '@org/checkout-api';
import { DeliveryModule } from '@org/delivery-api';
import { PaymentModule } from '@org/payment-api';
import { CustomerModule } from '@org/customer-api';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    CatalogModule,
    PaymentModule,
    DeliveryModule,
    CustomerModule,
    CheckoutModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
