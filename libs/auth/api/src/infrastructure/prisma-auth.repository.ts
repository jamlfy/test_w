import { Injectable } from '@nestjs/common';
import { Customer, Role, User } from '@prisma/client';
import { PrismaService } from '@org/shared-api';
import { AuthRepository, UserRecord } from '../domain/user';

type UserWithCustomer = User & { customer: Customer | null };

@Injectable()
export class PrismaAuthRepository implements AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const u = await this.prisma.user.findUnique({
      where: { email },
      include: { customer: true },
    });
    return u ? this.map(u) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const u = await this.prisma.user.findUnique({
      where: { id },
      include: { customer: true },
    });
    return u ? this.map(u) : null;
  }

  async createUser(input: {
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
  }): Promise<UserRecord> {
    const u = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        name: input.name,
        role: input.role,
        customer: input.customer ? { create: input.customer } : undefined,
      },
      include: { customer: true },
    });
    return this.map(u);
  }

  private map(u: UserWithCustomer): UserRecord {
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      customerId: u.customer?.id ?? null,
      passwordHash: u.passwordHash,
    };
  }
}
