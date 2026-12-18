import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { AuthRepository, UserRecord } from '../domain/user';

jest.mock('bcryptjs');

describe('AuthService', () => {
  const user: UserRecord = {
    id: 'u1',
    email: 'a@a.com',
    name: 'A',
    role: 'CUSTOMER',
    customerId: 'c1',
    passwordHash: 'hash',
  };
  const repo = (): AuthRepository => ({
    findByEmail: jest.fn(),
    findById: jest.fn(),
    createUser: jest.fn(),
  });
  const jwt = { sign: jest.fn().mockReturnValue('token') };

  beforeEach(() => {
    jest.clearAllMocks();
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
  });

  it('register: missing required fields -> validation', async () => {
    const service = new AuthService(repo() as never, jwt as never);
    const result = await service.register({
      email: '',
      password: 'p',
      name: 'A',
      phone: '1',
      addressLine: 'x',
      city: 'c',
    });
    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().code).toBe('VALIDATION');
  });

  it('register: email already exists -> conflict', async () => {
    const r = repo();
    (r.findByEmail as jest.Mock).mockResolvedValue(user);
    const service = new AuthService(r as never, jwt as never);
    const result = await service.register({
      email: 'a@a.com',
      password: 'p',
      name: 'A',
      phone: '1',
      addressLine: 'x',
      city: 'c',
    });
    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().code).toBe('CONFLICT');
  });

  it('register: success', async () => {
    const r = repo();
    (r.findByEmail as jest.Mock).mockResolvedValue(null);
    (r.createUser as jest.Mock).mockResolvedValue(user);
    const service = new AuthService(r as never, jwt as never);
    const result = await service.register({
      email: 'a@a.com',
      password: 'p',
      name: 'A',
      phone: '1',
      addressLine: 'x',
      city: 'c',
    });
    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap().accessToken).toBe('token');
  });

  it('login: user does not exist -> unauthorized', async () => {
    const r = repo();
    (r.findByEmail as jest.Mock).mockResolvedValue(null);
    const service = new AuthService(r as never, jwt as never);
    const result = await service.login('a@a.com', 'p');
    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().code).toBe('UNAUTHORIZED');
  });

  it('login: invalid password -> unauthorized', async () => {
    const r = repo();
    (r.findByEmail as jest.Mock).mockResolvedValue(user);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);
    const service = new AuthService(r as never, jwt as never);
    const result = await service.login('a@a.com', 'bad');
    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().code).toBe('UNAUTHORIZED');
  });

  it('login: success', async () => {
    const r = repo();
    (r.findByEmail as jest.Mock).mockResolvedValue(user);
    const service = new AuthService(r as never, jwt as never);
    const result = await service.login('a@a.com', 'p');
    expect(result.isOk()).toBe(true);
  });

  it('me: user does not exist -> unauthorized', async () => {
    const r = repo();
    (r.findById as jest.Mock).mockResolvedValue(null);
    const service = new AuthService(r as never, jwt as never);
    const result = await service.me('u1');
    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().code).toBe('UNAUTHORIZED');
  });

  it('me: success', async () => {
    const r = repo();
    (r.findById as jest.Mock).mockResolvedValue(user);
    const service = new AuthService(r as never, jwt as never);
    const result = await service.me('u1');
    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap().email).toBe('a@a.com');
  });
});
