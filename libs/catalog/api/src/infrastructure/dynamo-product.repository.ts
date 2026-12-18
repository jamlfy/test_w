import { Injectable } from '@nestjs/common';
import { GetCommand, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoDbService } from '@org/shared-api';
import { Product, ProductRepository } from '../domain/product';

@Injectable()
export class DynamoProductRepository implements ProductRepository {
  constructor(private readonly db: DynamoDbService) {}

  async findAll(): Promise<Product[]> {
    const res = await this.db.doc.send(
      new ScanCommand({
        TableName: this.db.tableName,
        FilterExpression: 'begins_with(PK, :pk) AND SK = PK',
        ExpressionAttributeValues: { ':pk': 'PRODUCT#' },
      }),
    );
    const items = (res.Items ?? []) as Array<Record<string, unknown>>;
    return items
      .map((i) => this.toProduct(i))
      .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
  }

  async findById(id: string): Promise<Product | null> {
    const res = await this.db.doc.send(
      new GetCommand({
        TableName: this.db.tableName,
        Key: { PK: `PRODUCT#${id}`, SK: `PRODUCT#${id}` },
      }),
    );
    if (!res.Item) return null;
    return this.toProduct(res.Item as Record<string, unknown>);
  }

  async reserveStockAtomic(id: string, quantity: number): Promise<boolean> {
    try {
      await this.db.doc.send(
        new UpdateCommand({
          TableName: this.db.tableName,
          Key: { PK: `PRODUCT#${id}`, SK: `PRODUCT#${id}` },
          UpdateExpression: 'SET stock = stock - :q',
          ConditionExpression: 'attribute_exists(PK) AND stock >= :q',
          ExpressionAttributeValues: { ':q': quantity },
        }),
      );
      return true;
    } catch (e) {
      if ((e as { name?: string }).name === 'ConditionalCheckFailedException')
        return false;
      throw e;
    }
  }

  async releaseStockAtomic(id: string, quantity: number): Promise<void> {
    await this.db.doc.send(
      new UpdateCommand({
        TableName: this.db.tableName,
        Key: { PK: `PRODUCT#${id}`, SK: `PRODUCT#${id}` },
        UpdateExpression: 'SET stock = stock + :q',
        ConditionExpression: 'attribute_exists(PK)',
        ExpressionAttributeValues: { ':q': quantity },
      }),
    );
  }

  private toProduct(
    i: Record<string, unknown>,
  ): Product & { createdAt?: string } {
    return {
      id: String(i.id),
      name: String(i.name),
      description: String(i.description ?? ''),
      priceInCents: Number(i.priceInCents),
      currency: String(i.currency ?? 'COP'),
      stock: Number(i.stock ?? 0),
      imageUrl: (i.imageUrl as string | null) ?? null,
      createdAt: (i.createdAt as string | undefined) ?? undefined,
    };
  }
}
