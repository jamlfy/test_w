import { AuthController } from './auth.controller';
import { AuthService } from '../application/auth.service';
import { unauthorized } from '@org/shared-api';

describe('AuthController', () => {
  const tokens = {
    accessToken: 't',
    user: {
      id: 'u1',
      email: 'a@a.com',
      name: 'A',
      role: 'CUSTOMER' as const,
      customerId: 'c1',
    },
  };

  it('register: initial state and registers user', async () => {
    const auth = {
      register: jest
        .fn()
        .mockResolvedValue({ isErr: () => false, value: tokens }),
    } as unknown as AuthService;
    const controller = new AuthController(auth);
    const body = {
      email: 'a@a.com',
      password: 'p',
      name: 'A',
      phone: '1',
      addressLine: 'x',
      city: 'c',
    };
    expect(auth.register as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.register(body)).resolves.toEqual(tokens);
  });

  it('register: error', async () => {
    const auth = {
      register: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: unauthorized('x') }),
    } as unknown as AuthService;
    const controller = new AuthController(auth);
    await expect(
      controller.register({
        email: 'a@a.com',
        password: 'p',
        name: 'A',
        phone: '1',
        addressLine: 'x',
        city: 'c',
      }),
    ).rejects.toBeDefined();
  });

  it('login: initial state and returns tokens', async () => {
    const auth = {
      login: jest.fn().mockResolvedValue({ isErr: () => false, value: tokens }),
    } as unknown as AuthService;
    const controller = new AuthController(auth);
    expect(auth.login as jest.Mock).not.toHaveBeenCalled();
    await expect(
      controller.login({ email: 'a@a.com', password: 'p' }),
    ).resolves.toEqual(tokens);
  });

  it('login: error', async () => {
    const auth = {
      login: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: unauthorized('x') }),
    } as unknown as AuthService;
    const controller = new AuthController(auth);
    await expect(
      controller.login({ email: 'a@a.com', password: 'p' }),
    ).rejects.toBeDefined();
  });

  it('me: initial state and returns user', async () => {
    const auth = {
      me: jest
        .fn()
        .mockResolvedValue({ isErr: () => false, value: tokens.user }),
    } as unknown as AuthService;
    const controller = new AuthController(auth);
    const req = {
      user: {
        id: 'u1',
        email: 'a@a.com',
        role: 'CUSTOMER' as const,
        customerId: 'c1',
      },
    } as never;
    expect(auth.me as jest.Mock).not.toHaveBeenCalled();
    await expect(controller.me(req)).resolves.toEqual(tokens.user);
  });

  it('me: error', async () => {
    const auth = {
      me: jest
        .fn()
        .mockResolvedValue({ isErr: () => true, error: unauthorized('x') }),
    } as unknown as AuthService;
    const controller = new AuthController(auth);
    const req = {
      user: {
        id: 'u1',
        email: 'a@a.com',
        role: 'CUSTOMER' as const,
        customerId: 'c1',
      },
    } as never;
    await expect(controller.me(req)).rejects.toBeDefined();
  });
});
