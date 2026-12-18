export type DeliveryStatus =
  'PENDING' | 'ASSIGNED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface Delivery {
  id: string;
  transactionId: string;
  customerId: string;
  addressLine: string;
  city: string;
  status: DeliveryStatus;
}

export interface DeliveryRepository {
  createPending(input: {
    transactionId: string;
    customerId: string;
    addressLine: string;
    city: string;
  }): Promise<Delivery>;
  assignByTransaction(transactionId: string): Promise<void>;
  cancelByTransaction(transactionId: string): Promise<void>;
  findById(id: string): Promise<Delivery | null>;
  findByTransaction(transactionId: string): Promise<Delivery | null>;
}

export const DELIVERY_REPOSITORY = Symbol('DELIVERY_REPOSITORY');
