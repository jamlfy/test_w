export interface Customer {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
}

export interface CustomerRepository {
  findById(id: string): Promise<Customer | null>;
  findByUserId(userId: string): Promise<Customer | null>;
}

export const CUSTOMER_REPOSITORY = Symbol('CUSTOMER_REPOSITORY');
