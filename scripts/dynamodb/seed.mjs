import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import bcrypt from 'bcryptjs';

const tableName = process.env.DYNAMODB_TABLE || 'store';
const endpoint = process.env.DYNAMODB_ENDPOINT;
const region = process.env.AWS_REGION || 'us-east-1';

const client = new DynamoDBClient({
  region,
  ...(endpoint
    ? {
        endpoint,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'local',
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'local',
        },
      }
    : {}),
});
const doc = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

async function putIfMissing(item) {
  try {
    await doc.send(
      new PutCommand({
        TableName: tableName,
        Item: item,
        ConditionExpression: 'attribute_not_exists(PK)',
      }),
    );
    return true;
  } catch (e) {
    if (e.name === 'ConditionalCheckFailedException') return false;
    throw e;
  }
}

const now = new Date().toISOString();
const passwordHash = await bcrypt.hash('password123', 10);
const userId = '11111111-1111-4111-8111-111111111111';
const customerId = '22222222-2222-4222-8222-222222222222';

const user = {
  PK: `USER#${userId}`,
  SK: `USER#${userId}`,
  GSI1PK: 'EMAIL#demo@store.test',
  GSI1SK: `USER#${userId}`,
  entity: 'USER',
  id: userId,
  email: 'demo@store.test',
  passwordHash,
  name: 'Demo Customer',
  role: 'CUSTOMER',
  customerId,
  createdAt: now,
  updatedAt: now,
};

const emailLock = {
  PK: 'EMAIL#demo@store.test',
  SK: 'EMAIL#demo@store.test',
  entity: 'EMAIL_LOCK',
  userId,
};

const customer = {
  PK: `CUSTOMER#${customerId}`,
  SK: `CUSTOMER#${customerId}`,
  GSI1PK: `USER#${userId}`,
  GSI1SK: `CUSTOMER#${customerId}`,
  entity: 'CUSTOMER',
  id: customerId,
  userId,
  name: 'Demo Customer',
  email: 'demo@store.test',
  phone: '+573001234567',
  addressLine: 'Calle 123 #45-67',
  city: 'Bogotá',
  createdAt: now,
  updatedAt: now,
};

const product = {
  PK: 'PRODUCT#prod_demo_001',
  SK: 'PRODUCT#prod_demo_001',
  entity: 'PRODUCT',
  id: 'prod_demo_001',
  name: 'Audífonos Wireless Pro',
  description:
    'Audífonos inalámbricos con cancelación de ruido, batería de 30 horas y estuche de carga rápida. Ideales para trabajo y entretenimiento.',
  priceInCents: 18990000,
  currency: 'COP',
  stock: 10,
  imageUrl:
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80&auto=format&fit=crop',
  createdAt: now,
  updatedAt: now,
};

const results = await Promise.all([
  putIfMissing(emailLock),
  putIfMissing(user),
  putIfMissing(customer),
  putIfMissing(product),
]);

console.log('Seeded DynamoDB:', {
  tableName,
  created: results.filter(Boolean).length,
  skipped: results.filter((r) => !r).length,
});
