import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { toHttpException } from '../../../shared/presentation/http-error';
import { CheckoutService } from '../application/checkout.service';

@Controller('transactions')
@UseGuards(AuthGuard('jwt'))
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Post()
  async create(@Body() body: any, @Req() req: any) {
    const result = await this.checkout.createPending({
      productId: body.productId,
      quantity: body.quantity ?? 1,
      idempotencyKey: body.idempotencyKey,
      customerId: req.user.customerId,
      customerEmail: req.user.email,
      customerName: body.customer?.name || req.user.name,
      customerPhone: body.customer?.phone || '',
      delivery: {
        addressLine: body.delivery?.addressLine,
        city: body.delivery?.city,
      },
    });
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @Post(':id/pay')
  async pay(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const result = await this.checkout.processPayment({
      transactionId: id,
      customerId: req.user.customerId,
      customerEmail: req.user.email,
      cardToken: body.cardToken,
      acceptanceToken: body.acceptanceToken,
      paymentBrand: body.paymentBrand,
      paymentLast4: body.paymentLast4,
    });
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @Get(':id')
  async get(@Param('id') id: string, @Req() req: any) {
    const result = await this.checkout.getById(id, req.user);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }
}
