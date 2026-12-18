import { Injectable } from '@nestjs/common';
import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

type DynamoDbDocumentClient = DynamoDBDocumentClient & {
  send(command: unknown): Promise<unknown>;
};

@Injectable()
export class DynamoDbService {
  private _client?: DynamoDBClient;
  private _doc?: DynamoDbDocumentClient;
  readonly tableName: string;

  constructor() {
    this.tableName = process.env.DYNAMODB_TABLE || 'store';
  }

  get client(): DynamoDBClient {
    this.ensure();
    return this._client as DynamoDBClient;
  }

  get doc(): DynamoDbDocumentClient {
    this.ensure();
    return this._doc as DynamoDbDocumentClient;
  }

  private ensure() {
    if (this._doc) return;
    // Lazy require to keep Jest/CJS test runs working when DynamoDB provider is not selected.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DynamoDBClient: DynamoDBClientCtor } =
      require('@aws-sdk/client-dynamodb') as typeof import('@aws-sdk/client-dynamodb');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DynamoDBDocumentClient } =
      require('@aws-sdk/lib-dynamodb') as typeof import('@aws-sdk/lib-dynamodb');

    const endpoint = process.env.DYNAMODB_ENDPOINT;
    const region = process.env.AWS_REGION || 'us-east-1';

    this._client = new DynamoDBClientCtor({
      region,
      ...(endpoint ? { endpoint } : {}),
    });
    this._doc = DynamoDBDocumentClient.from(this._client, {
      marshallOptions: { removeUndefinedValues: true },
    }) as unknown as DynamoDbDocumentClient;
  }
}
