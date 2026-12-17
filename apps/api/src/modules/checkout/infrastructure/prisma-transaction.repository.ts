import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { CreatePendingInput, Transaction, TransactionRepository } from '../domain/transaction';

@Injectable()
export class PrismaTransactionRepository implements TransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Transaction | null> {
    return this.prisma.transaction.findUnique({ where: { id } }) as any;
  }

  async findByIdempotencyKey(key: string): Promise<Transaction | null> {
    return this.prisma.transaction.findUnique({ where: { idempotencyKey: key } }) as any;
  }

  async findByReference(reference: string): Promise<Transaction | null> {
    return this.prisma.transaction.findUnique({ where: { reference } }) as any;
  }

  async createPending(input: CreatePendingInput): Promise<Transaction> {
    return this.prisma.transaction.create({
      data: {
        reference: input.reference,
        productId: input.productId,
        customerId: input.customerId,
        quantity: input.quantity,
        productAmountInCents: input.productAmountInCents,
        baseFeeInCents: input.baseFeeInCents,
        deliveryFeeInCents: input.deliveryFeeInCents,
        totalInCents: input.totalInCents,
        idempotencyKey: input.idempotencyKey,
        status: 'PENDING',
      },
    }) as any;
  }

  async updateResult(id: string, data: any): Promise<Transaction> {
    return this.prisma.transaction.update({ where: { id }, data }) as any;
  }
}
