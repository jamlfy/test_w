import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { DynamoDbService } from '@org/shared-api';
import {
  CreatePendingInput,
  Transaction,
  TransactionRepository,
  TransactionStatus,
} from '../domain/transaction';

@Injectable()
export class DynamoTransactionRepository implements TransactionRepository {
  constructor(private readonly db: DynamoDbService) {}

  async findById(id: string): Promise<Transaction | null> {
    const res = await this.db.doc.send(
      new GetCommand({
        TableName: this.db.tableName,
        Key: { PK: `TX#${id}`, SK: `TX#${id}` },
      }),
    );
    return res.Item ? this.map(res.Item as Record<string, unknown>) : null;
  }

  async findByIdempotencyKey(key: string): Promise<Transaction | null> {
    const res = await this.db.doc.send(
      new QueryCommand({
        TableName: this.db.tableName,
        IndexName: 'GSI2',
        KeyConditionExpression: 'GSI2PK = :pk',
        ExpressionAttributeValues: { ':pk': `IDEMPOTENCY#${key}` },
        Limit: 1,
      }),
    );
    const item = res.Items?.[0];
    return item ? this.map(item as Record<string, unknown>) : null;
  }

  async findByReference(reference: string): Promise<Transaction | null> {
    const res = await this.db.doc.send(
      new QueryCommand({
        TableName: this.db.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': `TXREF#${reference}` },
        Limit: 1,
      }),
    );
    const item = res.Items?.[0];
    return item ? this.map(item as Record<string, unknown>) : null;
  }

  async createPending(input: CreatePendingInput): Promise<Transaction> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const item: Record<string, unknown> = {
      PK: `TX#${id}`,
      SK: `TX#${id}`,
      entity: 'TRANSACTION',
      id,
      reference: input.reference,
      productId: input.productId,
      customerId: input.customerId,
      quantity: input.quantity,
      productAmountInCents: input.productAmountInCents,
      baseFeeInCents: input.baseFeeInCents,
      deliveryFeeInCents: input.deliveryFeeInCents,
      totalInCents: input.totalInCents,
      status: 'PENDING',
      wompiTransactionId: null,
      wompiStatus: null,
      paymentBrand: null,
      paymentLast4: null,
      idempotencyKey: input.idempotencyKey,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
      GSI1PK: `TXREF#${input.reference}`,
      GSI1SK: `TX#${id}`,
      GSI2PK: `IDEMPOTENCY#${input.idempotencyKey}`,
      GSI2SK: `TX#${id}`,
    };

    const idempotencyLock = {
      PK: `IDEMPOTENCY#${input.idempotencyKey}`,
      SK: `IDEMPOTENCY#${input.idempotencyKey}`,
      entity: 'IDEMPOTENCY_LOCK',
      txId: id,
      createdAt: now,
    };

    try {
      await this.db.doc.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.db.tableName,
                Item: idempotencyLock,
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
            {
              Put: {
                TableName: this.db.tableName,
                Item: item,
                ConditionExpression: 'attribute_not_exists(PK)',
              },
            },
          ],
        }),
      );
      return this.map(item);
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (
        name === 'ConditionalCheckFailedException' ||
        name === 'TransactionCanceledException'
      ) {
        const err = Object.assign(new Error('Unique constraint'), {
          code: 'P2002',
        });
        throw err;
      }
      throw e;
    }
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
    const names: Record<string, string> = { '#updatedAt': 'updatedAt' };
    const values: Record<string, unknown> = {
      ':updatedAt': new Date().toISOString(),
    };
    const sets: string[] = ['#updatedAt = :updatedAt'];

    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      names[`#${k}`] = k;
      values[`:${k}`] = v;
      sets.push(`#${k} = :${k}`);
    }

    const res = await this.db.doc.send(
      new UpdateCommand({
        TableName: this.db.tableName,
        Key: { PK: `TX#${id}`, SK: `TX#${id}` },
        UpdateExpression: `SET ${sets.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ReturnValues: 'ALL_NEW',
        ConditionExpression: 'attribute_exists(PK)',
      }),
    );

    return this.map(res.Attributes as Record<string, unknown>);
  }

  private map(tx: Record<string, unknown>): Transaction {
    return {
      id: String(tx.id),
      reference: String(tx.reference),
      productId: String(tx.productId),
      customerId: String(tx.customerId),
      quantity: Number(tx.quantity),
      productAmountInCents: Number(tx.productAmountInCents),
      baseFeeInCents: Number(tx.baseFeeInCents),
      deliveryFeeInCents: Number(tx.deliveryFeeInCents),
      totalInCents: Number(tx.totalInCents),
      status: String(tx.status) as TransactionStatus,
      wompiTransactionId: (tx.wompiTransactionId as string | null) ?? null,
      wompiStatus: (tx.wompiStatus as string | null) ?? null,
      paymentBrand: (tx.paymentBrand as string | null) ?? null,
      paymentLast4: (tx.paymentLast4 as string | null) ?? null,
      idempotencyKey: String(tx.idempotencyKey),
      errorMessage: (tx.errorMessage as string | null) ?? null,
      createdAt: new Date(String(tx.createdAt)),
    };
  }
}
