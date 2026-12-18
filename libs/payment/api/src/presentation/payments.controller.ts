import { Controller, Get } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { PAYMENT_GATEWAY, PaymentGateway } from '../domain/payment-gateway';

@Controller('payments')
export class PaymentsController {
  constructor(
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  @Get('config')
  async config() {
    const tokens = await this.gateway.getAcceptanceToken();
    return {
      publicKey: process.env.WOMPI_PUBLIC_KEY || '',
      baseUrl:
        process.env.WOMPI_BASE_URL || 'https://api-sandbox.co.uat.wompi.dev/v1',
      currency: 'COP',
      baseFeeInCents: Number(process.env.BASE_FEE_CENTS || 500000),
      deliveryFeeInCents: Number(process.env.DELIVERY_FEE_CENTS || 900000),
      acceptanceToken: tokens.acceptanceToken,
      personalAuthToken: tokens.personalAuthToken,
    };
  }
}
