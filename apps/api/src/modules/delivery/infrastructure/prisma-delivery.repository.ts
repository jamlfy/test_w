import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { Delivery, DeliveryRepository } from '../domain/delivery';

@Injectable()
export class PrismaDeliveryRepository implements DeliveryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createPending(input: { transactionId: string; customerId: string; addressLine: string; city: string }): Promise<Delivery> {
    return this.prisma.delivery.upsert({
      where: { transactionId: input.transactionId },
      update: {},
      create: { ...input, status: 'PENDING' },
    }) as any;
  }

  async assignByTransaction(transactionId: string): Promise<void> {
    await this.prisma.delivery.updateMany({ where: { transactionId }, data: { status: 'ASSIGNED' } });
  }

  async cancelByTransaction(transactionId: string): Promise<void> {
    await this.prisma.delivery.updateMany({ where: { transactionId }, data: { status: 'CANCELLED' } });
  }

  async findById(id: string): Promise<Delivery | null> {
    return this.prisma.delivery.findUnique({ where: { id } }) as any;
  }

  async findByTransaction(transactionId: string): Promise<Delivery | null> {
    return this.prisma.delivery.findUnique({ where: { transactionId } }) as any;
  }
}
