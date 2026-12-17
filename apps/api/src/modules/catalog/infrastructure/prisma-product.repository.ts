import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { Product, ProductRepository } from '../domain/product';

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Product[]> {
    return this.prisma.product.findMany({ orderBy: { createdAt: 'asc' } });
  }

  async findById(id: string): Promise<Product | null> {
    return this.prisma.product.findUnique({ where: { id } });
  }

  async reserveStockAtomic(id: string, quantity: number): Promise<boolean> {
    const result = await this.prisma.$executeRaw`
      UPDATE "Product"
      SET "stock" = "stock" - ${quantity}, "updatedAt" = NOW()
      WHERE "id" = ${id} AND "stock" >= ${quantity}
    `;
    return Number(result) > 0;
  }

  async releaseStockAtomic(id: string, quantity: number): Promise<void> {
    await this.prisma.product.update({
      where: { id },
      data: { stock: { increment: quantity } },
    });
  }
}
