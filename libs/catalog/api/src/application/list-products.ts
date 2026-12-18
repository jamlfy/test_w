import { Inject, Injectable } from '@nestjs/common';
import { ok, Result } from 'neverthrow';
import { DomainError } from '@org/shared-api';
import {
  PRODUCT_REPOSITORY,
  Product,
  ProductRepository,
} from '../domain/product';

@Injectable()
export class ListProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly repo: ProductRepository,
  ) {}

  async execute(): Promise<Result<Product[], DomainError>> {
    return ok(await this.repo.findAll());
  }
}
