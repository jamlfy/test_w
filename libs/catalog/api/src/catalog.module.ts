import { Module } from '@nestjs/common';
import { PrismaService } from '@org/shared-api';
import { GetProductUseCase } from './application/get-product';
import { ListProductsUseCase } from './application/list-products';
import { PRODUCT_REPOSITORY } from './domain/product';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { CatalogController } from './presentation/catalog.controller';

@Module({
  controllers: [CatalogController],
  providers: [
    PrismaService,
    ListProductsUseCase,
    GetProductUseCase,
    PrismaProductRepository,
    { provide: PRODUCT_REPOSITORY, useExisting: PrismaProductRepository },
  ],
  exports: [PRODUCT_REPOSITORY, PrismaService],
})
export class CatalogModule {}
