import { Module } from '@nestjs/common';
import { DynamoDbService, PrismaService } from '@org/shared-api';
import { DELIVERY_REPOSITORY } from './domain/delivery';
import { DynamoDeliveryRepository } from './infrastructure/dynamo-delivery.repository';
import { PrismaDeliveryRepository } from './infrastructure/prisma-delivery.repository';
import { DeliveryController } from './presentation/delivery.controller';

@Module({
  controllers: [DeliveryController],
  providers: [
    PrismaService,
    DynamoDbService,
    {
      provide: DELIVERY_REPOSITORY,
      useFactory: (prisma: PrismaService, dynamo: DynamoDbService) =>
        process.env.DB_PROVIDER === 'dynamodb'
          ? new DynamoDeliveryRepository(dynamo)
          : new PrismaDeliveryRepository(prisma),
      inject: [PrismaService, DynamoDbService],
    },
  ],
  exports: [DELIVERY_REPOSITORY],
})
export class DeliveryModule {}
