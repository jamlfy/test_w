import { Injectable } from '@nestjs/common';
import { GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoDbService } from '@org/shared-api';
import { Customer, CustomerRepository } from '../../domain/customer';

@Injectable()
export class DynamoCustomerRepository implements CustomerRepository {
  constructor(private readonly db: DynamoDbService) {}

  async findById(id: string): Promise<Customer | null> {
    const res = await this.db.doc.send(
      new GetCommand({
        TableName: this.db.tableName,
        Key: { PK: `CUSTOMER#${id}`, SK: `CUSTOMER#${id}` },
      }),
    );
    return res.Item ? this.map(res.Item as Record<string, unknown>) : null;
  }

  async findByUserId(userId: string): Promise<Customer | null> {
    const res = await this.db.doc.send(
      new QueryCommand({
        TableName: this.db.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': `USER#${userId}` },
        Limit: 1,
      }),
    );
    const item = res.Items?.[0];
    return item ? this.map(item as Record<string, unknown>) : null;
  }

  private map(c: Record<string, unknown>): Customer {
    return {
      id: String(c.id),
      userId: String(c.userId),
      name: String(c.name),
      email: String(c.email),
      phone: String(c.phone),
      addressLine: String(c.addressLine),
      city: String(c.city),
    };
  }
}
