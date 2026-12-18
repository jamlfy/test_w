export interface WompiCardChargeInput {
  reference: string;
  amountInCents: number;
  currency: string;
  customerEmail: string;
  cardToken: string;
  acceptanceToken: string;
  installments?: number;
}

export interface WompiChargeResult {
  id: string;
  status: string;
  reference: string;
  raw?: unknown;
}

export interface PaymentGateway {
  getAcceptanceToken(): Promise<{
    acceptanceToken: string;
    personalAuthToken: string;
  }>;
  chargeCard(input: WompiCardChargeInput): Promise<WompiChargeResult>;
  getTransaction(id: string): Promise<WompiChargeResult>;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
