import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { err, ok, Result } from 'neverthrow';
import {
  conflict,
  DomainError,
  unauthorized,
  validation,
} from '@org/shared-api';
import {
  AUTH_REPOSITORY,
  AuthRepository,
  AuthUser,
  UserRecord,
} from '../domain/user';

export interface AuthTokens {
  accessToken: string;
  user: AuthUser;
}

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  phone: string;
  addressLine: string;
  city: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_REPOSITORY) private readonly repo: AuthRepository,
    private readonly jwt: JwtService,
  ) {}

  async register(
    input: RegisterInput,
  ): Promise<Result<AuthTokens, DomainError>> {
    if (!input.email || !input.password || !input.name) {
      return err(validation('Missing required fields'));
    }
    const existing = await this.repo.findByEmail(input.email.toLowerCase());
    if (existing) return err(conflict('Email already registered'));
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.repo.createUser({
      email: input.email.toLowerCase(),
      passwordHash,
      name: input.name,
      role: 'CUSTOMER',
      customer: {
        name: input.name,
        email: input.email.toLowerCase(),
        phone: input.phone,
        addressLine: input.addressLine,
        city: input.city,
      },
    });
    return ok(this.issue(user));
  }

  async login(
    email: string,
    password: string,
  ): Promise<Result<AuthTokens, DomainError>> {
    const user = await this.repo.findByEmail(email.toLowerCase());
    if (!user) return err(unauthorized('Invalid credentials'));
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return err(unauthorized('Invalid credentials'));
    return ok(this.issue(user));
  }

  async me(userId: string): Promise<Result<AuthUser, DomainError>> {
    const user = await this.repo.findById(userId);
    if (!user) return err(unauthorized());
    const { passwordHash: _passwordHash, ...safe } = user;
    return ok(safe);
  }

  private issue(user: UserRecord): AuthTokens {
    const safe: AuthUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      customerId: user.customerId ?? null,
    };
    const accessToken = this.jwt.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
      customerId: safe.customerId,
    });
    return { accessToken, user: safe };
  }
}
