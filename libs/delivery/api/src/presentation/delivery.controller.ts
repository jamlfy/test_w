import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { toHttpException } from '@org/shared-api';
import { forbidden, notFound } from '@org/shared-api';
import { Inject } from '@nestjs/common';
import { DELIVERY_REPOSITORY, DeliveryRepository } from '../domain/delivery';

interface RequestUser {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  customerId: string | null;
}
type AuthenticatedRequest = Request & { user: RequestUser };

@Controller('deliveries')
@UseGuards(AuthGuard('jwt'))
export class DeliveryController {
  constructor(
    @Inject(DELIVERY_REPOSITORY) private readonly repo: DeliveryRepository,
  ) {}

  @Get(':id')
  async get(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const d = await this.repo.findById(id);
    if (!d) return toHttpException(notFound('Delivery not found'));
    if (req.user.role !== 'ADMIN' && d.customerId !== req.user.customerId)
      return toHttpException(forbidden());
    return d;
  }

  @Get()
  async byTransaction(
    @Query('transactionId') transactionId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!transactionId)
      return toHttpException(notFound('transactionId is required'));
    const d = await this.repo.findByTransaction(transactionId);
    if (!d) return toHttpException(notFound('Delivery not found'));
    if (req.user.role !== 'ADMIN' && d.customerId !== req.user.customerId)
      return toHttpException(forbidden());
    return d;
  }
}
