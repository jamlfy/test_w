export class DynamoDBDocumentClient {
  static from(client: unknown) {
    return { client, send: async () => ({}) };
  }
}
export class GetCommand {
  constructor(public input: unknown) {}
}
export class PutCommand {
  constructor(public input: unknown) {}
}
export class QueryCommand {
  constructor(public input: unknown) {}
}
export class ScanCommand {
  constructor(public input: unknown) {}
}
export class UpdateCommand {
  constructor(public input: unknown) {}
}
export class TransactWriteCommand {
  constructor(public input: unknown) {}
}
