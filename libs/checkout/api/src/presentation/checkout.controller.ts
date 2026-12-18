import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { toHttpException } from '@org/shared-api';
import { CheckoutService } from '../application/checkout.service';
import { CreateTransactionDto, PayTransactionDto } from './dto/checkout.dto';

interface RequestUser {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  customerId: string | null;
}
type AuthenticatedRequest = Request & { user: RequestUser };

@Controller('transactions')
@UseGuards(AuthGuard('jwt'))
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Post()
  async create(
    @Body() body: CreateTransactionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.checkout.createPending({
      productId: body.productId,
      quantity: body.quantity ?? 1,
      idempotencyKey: body.idempotencyKey,
      customerId: req.user.customerId ?? '',
      customerEmail: req.user.email,
      customerName: body.customer.name,
      customerPhone: body.customer.phone,
      delivery: body.delivery,
    });
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @Post(':id/pay')
  async pay(
    @Param('id') id: string,
    @Body() body: PayTransactionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.checkout.processPayment({
      transactionId: id,
      customerId: req.user.customerId ?? '',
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
  async get(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const result = await this.checkout.getById(id, req.user);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }
}
