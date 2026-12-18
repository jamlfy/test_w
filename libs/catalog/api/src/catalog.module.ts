import { Module } from '@nestjs/common';
import { DynamoDbService, PrismaService } from '@org/shared-api';
import { GetProductUseCase } from './application/get-product';
import { ListProductsUseCase } from './application/list-products';
import { PRODUCT_REPOSITORY } from './domain/product';
import { DynamoProductRepository } from './infrastructure/dynamo-product.repository';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { CatalogController } from './presentation/catalog.controller';

@Module({
  controllers: [CatalogController],
  providers: [
    PrismaService,
    DynamoDbService,
    ListProductsUseCase,
    GetProductUseCase,
    {
      provide: PRODUCT_REPOSITORY,
      useFactory: (prisma: PrismaService, dynamo: DynamoDbService) =>
        process.env.DB_PROVIDER === 'dynamodb'
          ? new DynamoProductRepository(dynamo)
          : new PrismaProductRepository(prisma),
      inject: [PrismaService, DynamoDbService],
    },
  ],
  exports: [PRODUCT_REPOSITORY, PrismaService, DynamoDbService],
})
export class CatalogModule {}
