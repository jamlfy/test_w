import {
  Body,
  Controller,
  Get,
  Injectable,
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
type MaybeAuthRequest = Request & { user?: RequestUser | null };

@Injectable()
class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest<TUser = RequestUser>(
    _err: unknown,
    user: TUser,
  ): TUser | null {
    return (user as TUser) ?? null;
  }
}

@Controller('transactions')
@UseGuards(OptionalJwtAuthGuard)
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Post()
  async create(
    @Body() body: CreateTransactionDto,
    @Req() req: MaybeAuthRequest,
  ) {
    const user = req.user ?? null;
    const result = await this.checkout.createPending({
      productId: body.productId,
      quantity: body.quantity ?? 1,
      idempotencyKey: body.idempotencyKey,
      customerId: user?.customerId ?? '',
      customerEmail: user?.email ?? body.customer.email,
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
    @Req() req: MaybeAuthRequest,
  ) {
    const user = req.user ?? null;
    const result = await this.checkout.processPayment({
      transactionId: id,
      customerId: user?.customerId ?? '',
      customerEmail: user?.email ?? '',
      cardToken: body.cardToken,
      acceptanceToken: body.acceptanceToken,
      paymentBrand: body.paymentBrand,
      paymentLast4: body.paymentLast4,
    });
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @Get(':id')
  async get(@Param('id') id: string, @Req() req: MaybeAuthRequest) {
    const user = req.user ?? { id: 'guest', role: 'CUSTOMER' as const, customerId: '' };
    const result = await this.checkout.getById(id, user);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }
}
