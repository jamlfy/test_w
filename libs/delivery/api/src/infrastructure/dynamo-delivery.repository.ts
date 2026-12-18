import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { DynamoDbService } from '@org/shared-api';
import {
  Delivery,
  DeliveryRepository,
  DeliveryStatus,
} from '../domain/delivery';

@Injectable()
export class DynamoDeliveryRepository implements DeliveryRepository {
  constructor(private readonly db: DynamoDbService) {}

  async createPending(input: {
    transactionId: string;
    customerId: string;
    addressLine: string;
    city: string;
  }): Promise<Delivery> {
    const existing = await this.findByTransaction(input.transactionId);
    if (existing) return existing;

    const id = randomUUID();
    const now = new Date().toISOString();
    const item: Record<string, unknown> = {
      PK: `DELIVERY#${id}`,
      SK: `DELIVERY#${id}`,
      entity: 'DELIVERY',
      id,
      transactionId: input.transactionId,
      customerId: input.customerId,
      addressLine: input.addressLine,
      city: input.city,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      GSI1PK: `TX#${input.transactionId}`,
      GSI1SK: `DELIVERY#${input.transactionId}`,
    };

    await this.db.doc.send(
      new PutCommand({
        TableName: this.db.tableName,
        Item: item,
        ConditionExpression: 'attribute_not_exists(PK)',
      }),
    );
    return this.map(item);
  }

  async assignByTransaction(transactionId: string): Promise<void> {
    const d = await this.findByTransaction(transactionId);
    if (!d) return;
    await this.db.doc.send(
      new UpdateCommand({
        TableName: this.db.tableName,
        Key: { PK: `DELIVERY#${d.id}`, SK: `DELIVERY#${d.id}` },
        UpdateExpression: 'SET #s = :s, updatedAt = :now',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: {
          ':s': 'ASSIGNED',
          ':now': new Date().toISOString(),
        },
      }),
    );
  }

  async cancelByTransaction(transactionId: string): Promise<void> {
    const d = await this.findByTransaction(transactionId);
    if (!d) return;
    await this.db.doc.send(
      new UpdateCommand({
        TableName: this.db.tableName,
        Key: { PK: `DELIVERY#${d.id}`, SK: `DELIVERY#${d.id}` },
        UpdateExpression: 'SET #s = :s, updatedAt = :now',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: {
          ':s': 'CANCELLED',
          ':now': new Date().toISOString(),
        },
      }),
    );
  }

  async findById(id: string): Promise<Delivery | null> {
    const res = await this.db.doc.send(
      new GetCommand({
        TableName: this.db.tableName,
        Key: { PK: `DELIVERY#${id}`, SK: `DELIVERY#${id}` },
      }),
    );
    return res.Item ? this.map(res.Item as Record<string, unknown>) : null;
  }

  async findByTransaction(transactionId: string): Promise<Delivery | null> {
    const res = await this.db.doc.send(
      new QueryCommand({
        TableName: this.db.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': `TX#${transactionId}` },
        Limit: 1,
      }),
    );
    const item = res.Items?.[0];
    return item ? this.map(item as Record<string, unknown>) : null;
  }

  private map(d: Record<string, unknown>): Delivery {
    return {
      id: String(d.id),
      transactionId: String(d.transactionId),
      customerId: String(d.customerId),
      addressLine: String(d.addressLine),
      city: String(d.city),
      status: String(d.status) as DeliveryStatus,
    };
  }
}
