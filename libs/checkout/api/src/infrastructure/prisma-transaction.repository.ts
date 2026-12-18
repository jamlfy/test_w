import { Injectable } from '@nestjs/common';
import { Prisma, Transaction as PrismaTransaction } from '@prisma/client';
import { PrismaService } from '@org/shared-api';
import {
  CreatePendingInput,
  Transaction,
  TransactionRepository,
  TransactionStatus,
} from '../domain/transaction';

function map(tx: PrismaTransaction): Transaction {
  return {
    id: tx.id,
    reference: tx.reference,
    productId: tx.productId,
    customerId: tx.customerId,
    quantity: tx.quantity,
    productAmountInCents: tx.productAmountInCents,
    baseFeeInCents: tx.baseFeeInCents,
    deliveryFeeInCents: tx.deliveryFeeInCents,
    totalInCents: tx.totalInCents,
    status: tx.status as TransactionStatus,
    wompiTransactionId: tx.wompiTransactionId,
    wompiStatus: tx.wompiStatus,
    paymentBrand: tx.paymentBrand,
    paymentLast4: tx.paymentLast4,
    idempotencyKey: tx.idempotencyKey,
    errorMessage: tx.errorMessage,
    createdAt: tx.createdAt,
  };
}

@Injectable()
export class PrismaTransactionRepository implements TransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Transaction | null> {
    const tx = await this.prisma.transaction.findUnique({ where: { id } });
    return tx ? map(tx) : null;
  }

  async findByIdempotencyKey(key: string): Promise<Transaction | null> {
    const tx = await this.prisma.transaction.findUnique({
      where: { idempotencyKey: key },
    });
    return tx ? map(tx) : null;
  }

  async findByReference(reference: string): Promise<Transaction | null> {
    const tx = await this.prisma.transaction.findUnique({
      where: { reference },
    });
    return tx ? map(tx) : null;
  }

  async createPending(input: CreatePendingInput): Promise<Transaction> {
    const tx = await this.prisma.transaction.create({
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
    });
    return map(tx);
  }

  async updateResult(
    id: string,
    data: Partial<
      Pick<
        Transaction,
        | 'status'
        | 'wompiTransactionId'
        | 'wompiStatus'
        | 'paymentBrand'
        | 'paymentLast4'
        | 'errorMessage'
      >
    >,
  ): Promise<Transaction> {
    const tx = await this.prisma.transaction.update({
      where: { id },
      data: data as Prisma.TransactionUpdateInput,
    });
    return map(tx);
  }
}
