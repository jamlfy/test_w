export type Role = 'CUSTOMER' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  customerId: string | null;
}

export interface UserRecord extends AuthUser {
  passwordHash: string;
}

export interface AuthRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  createUser(input: {
    email: string;
    passwordHash: string;
    name: string;
    role: Role;
    customer?: {
      name: string;
      email: string;
      phone: string;
      addressLine: string;
      city: string;
    };
  }): Promise<UserRecord>;
}

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');
