export type TransactionStatus =
  'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR' | 'VOIDED';

export interface Transaction {
  id: string;
  reference: string;
  productId: string;
  customerId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  status: TransactionStatus;
  wompiTransactionId: string | null;
  wompiStatus: string | null;
  paymentBrand: string | null;
  paymentLast4: string | null;
  idempotencyKey: string;
  errorMessage: string | null;
  createdAt: Date;
}

export interface CreatePendingInput {
  reference: string;
  productId: string;
  customerId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  idempotencyKey: string;
  delivery: { addressLine: string; city: string };
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export interface TransactionRepository {
  findById(id: string): Promise<Transaction | null>;
  findByIdempotencyKey(key: string): Promise<Transaction | null>;
  findByReference(reference: string): Promise<Transaction | null>;
  createPending(input: CreatePendingInput): Promise<Transaction>;
  updateResult(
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
  ): Promise<Transaction>;
}

export const TRANSACTION_REPOSITORY = Symbol('TRANSACTION_REPOSITORY');
