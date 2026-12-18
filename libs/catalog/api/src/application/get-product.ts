import { Inject, Injectable } from '@nestjs/common';
import { err, ok, Result } from 'neverthrow';
import { DomainError, notFound } from '@org/shared-api';
import {
  PRODUCT_REPOSITORY,
  Product,
  ProductRepository,
} from '../domain/product';

@Injectable()
export class GetProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly repo: ProductRepository,
  ) {}

  async execute(id: string): Promise<Result<Product, DomainError>> {
    const product = await this.repo.findById(id);
    if (!product) return err(notFound('Product not found', { id }));
    return ok(product);
  }
}
