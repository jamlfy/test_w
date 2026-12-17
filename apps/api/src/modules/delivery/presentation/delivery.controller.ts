import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { toHttpException } from '../../../shared/presentation/http-error';
import { forbidden, notFound } from '../../../shared/domain/errors';
import { Inject } from '@nestjs/common';
import { DELIVERY_REPOSITORY, DeliveryRepository } from '../domain/delivery';

@Controller('deliveries')
@UseGuards(AuthGuard('jwt'))
export class DeliveryController {
  constructor(@Inject(DELIVERY_REPOSITORY) private readonly repo: DeliveryRepository) {}

  @Get(':id')
  async get(@Param('id') id: string, @Req() req: any) {
    const d = await this.repo.findById(id);
    if (!d) return toHttpException(notFound('Delivery not found'));
    if (req.user.role !== 'ADMIN' && d.customerId !== req.user.customerId) return toHttpException(forbidden());
    return d;
  }

  @Get()
  async byTransaction(@Query('transactionId') transactionId: string, @Req() req: any) {
    if (!transactionId) return toHttpException(notFound('transactionId is required'));
    const d = await this.repo.findByTransaction(transactionId);
    if (!d) return toHttpException(notFound('Delivery not found'));
    if (req.user.role !== 'ADMIN' && d.customerId !== req.user.customerId) return toHttpException(forbidden());
    return d;
  }
}
