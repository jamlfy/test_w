import { Controller, Get, Param } from '@nestjs/common';
import { toHttpException } from '../../../shared/presentation/http-error';
import { GetProductUseCase } from '../application/get-product';
import { ListProductsUseCase } from '../application/list-products';

@Controller('products')
export class CatalogController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProduct: GetProductUseCase,
  ) {}

  @Get()
  async list() {
    const result = await this.listProducts.execute();
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const result = await this.getProduct.execute(id);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }
}
