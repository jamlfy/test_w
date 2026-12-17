import { Module } from '@nestjs/common';
import { PrismaService } from '../../shared/infrastructure/prisma.service';
import { DELIVERY_REPOSITORY } from './domain/delivery';
import { PrismaDeliveryRepository } from './infrastructure/prisma-delivery.repository';
import { DeliveryController } from './presentation/delivery.controller';

@Module({
  controllers: [DeliveryController],
  providers: [PrismaService, PrismaDeliveryRepository, { provide: DELIVERY_REPOSITORY, useExisting: PrismaDeliveryRepository }],
  exports: [DELIVERY_REPOSITORY],
})
export class DeliveryModule {}
