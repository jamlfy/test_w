import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { DynamoDbService } from '@org/shared-api';
import { AuthRepository, UserRecord } from '../domain/user';

@Injectable()
export class DynamoAuthRepository implements AuthRepository {
  constructor(private readonly db: DynamoDbService) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const res = await this.db.doc.send(
      new QueryCommand({
        TableName: this.db.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': `EMAIL#${email.toLowerCase()}` },
        Limit: 1,
      }),
    );
    const item = res.Items?.[0] as Record<string, unknown> | undefined;
    if (!item) return null;
    return this.map(item);
  }

  async findById(id: string): Promise<UserRecord | null> {
    const res = await this.db.doc.send(
      new GetCommand({
        TableName: this.db.tableName,
        Key: { PK: `USER#${id}`, SK: `USER#${id}` },
      }),
    );
    if (!res.Item) return null;
    return this.map(res.Item as Record<string, unknown>);
  }

  async createUser(input: {
    email: string;
    passwordHash: string;
    name: string;
    role: 'CUSTOMER' | 'ADMIN';
    customer?: {
      name: string;
      email: string;
      phone: string;
      addressLine: string;
      city: string;
    };
  }): Promise<UserRecord> {
    const userId = randomUUID();
    const customerId = input.customer ? randomUUID() : null;
    const now = new Date().toISOString();
    const email = input.email.toLowerCase();

    const userItem: Record<string, unknown> = {
      PK: `USER#${userId}`,
      SK: `USER#${userId}`,
      GSI1PK: `EMAIL#${email}`,
      GSI1SK: `USER#${userId}`,
      entity: 'USER',
      id: userId,
      email,
      passwordHash: input.passwordHash,
      name: input.name,
      role: input.role,
      customerId,
      createdAt: now,
      updatedAt: now,
    };

    const emailLock = {
      PK: `EMAIL#${email}`,
      SK: `EMAIL#${email}`,
      entity: 'EMAIL_LOCK',
      userId,
    };

    if (!input.customer) {
      await this.db.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.db.tableName,
                Item: emailLock,
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            {
              Put: {
                TableName: this.db.tableName,
                Item: userItem,
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
          ],
        }),
      );
      return this.map(userItem);
    }

    const customerItem: Record<string, unknown> = {
      PK: `CUSTOMER#${customerId}`,
      SK: `CUSTOMER#${customerId}`,
      GSI1PK: `USER#${userId}`,
      GSI1SK: `CUSTOMER#${customerId}`,
      entity: 'CUSTOMER',
      id: customerId,
      userId,
      name: input.customer.name,
      email: input.customer.email.toLowerCase(),
      phone: input.customer.phone,
      addressLine: input.customer.addressLine,
      city: input.customer.city,
      createdAt: now,
      updatedAt: now,
    };

    await this.db.doc.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: this.db.tableName,
              Item: emailLock,
              ConditionExpression: 'attribute_not_exists(PK)',
            },
          },
          {
            Put: {
              TableName: this.db.tableName,
              Item: userItem,
              ConditionExpression: 'attribute_not_exists(PK)',
            },
          },
          {
            Put: {
              TableName: this.db.tableName,
              Item: customerItem,
              ConditionExpression: 'attribute_not_exists(PK)',
            },
          },
        ],
      }),
    );

    return this.map(userItem);
  }

  private map(u: Record<string, unknown>): UserRecord {
    return {
      id: String(u.id),
      email: String(u.email),
      name: String(u.name),
      role: (u.role as UserRecord['role']) ?? 'CUSTOMER',
      customerId: (u.customerId as string | null) ?? null,
      passwordHash: String(u.passwordHash),
    };
  }
}
