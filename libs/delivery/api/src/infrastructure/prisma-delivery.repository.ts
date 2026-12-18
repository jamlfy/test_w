import { Injectable } from '@nestjs/common';
import { Delivery as PrismaDelivery } from '@prisma/client';
import { PrismaService } from '@org/shared-api';
import {
  Delivery,
  DeliveryRepository,
  DeliveryStatus,
} from '../domain/delivery';

function map(d: PrismaDelivery): Delivery {
  return {
    id: d.id,
    transactionId: d.transactionId,
    customerId: d.customerId,
    addressLine: d.addressLine,
    city: d.city,
    status: d.status as DeliveryStatus,
  };
}

@Injectable()
export class PrismaDeliveryRepository implements DeliveryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createPending(input: {
    transactionId: string;
    customerId: string;
    addressLine: string;
    city: string;
  }): Promise<Delivery> {
    const d = await this.prisma.delivery.upsert({
      where: { transactionId: input.transactionId },
      update: {},
      create: { ...input, status: 'PENDING' },
    });
    return map(d);
  }

  async assignByTransaction(transactionId: string): Promise<void> {
    await this.prisma.delivery.updateMany({
      where: { transactionId },
      data: { status: 'ASSIGNED' },
    });
  }

  async cancelByTransaction(transactionId: string): Promise<void> {
    await this.prisma.delivery.updateMany({
      where: { transactionId },
      data: { status: 'CANCELLED' },
    });
  }

  async findById(id: string): Promise<Delivery | null> {
    const d = await this.prisma.delivery.findUnique({ where: { id } });
    return d ? map(d) : null;
  }

  async findByTransaction(transactionId: string): Promise<Delivery | null> {
    const d = await this.prisma.delivery.findUnique({
      where: { transactionId },
    });
    return d ? map(d) : null;
  }
}
