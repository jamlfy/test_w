import { AuthController } from './auth.controller';
import { AuthService } from '../application/auth.service';

describe('AuthController', () => {
  const tokens = { accessToken: 't', user: { id: 'u1', email: 'a@a.com', name: 'A', role: 'CUSTOMER' as const, customerId: 'c1' } };

  it('register: estado inicial y registra usuario', async () => {
    const auth = { register: jest.fn().mockResolvedValue({ isErr: () => false, value: tokens }) } as unknown as AuthService;
    const controller = new AuthController(auth);
    const body = { email: 'a@a.com', password: 'p', name: 'A', phone: '1', addressLine: 'x', city: 'c' };

    expect((auth.register as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.register(body);
    expect(auth.register).toHaveBeenCalledWith(body);
    expect(result).toEqual(tokens);
  });

  it('login: estado inicial y retorna tokens', async () => {
    const auth = { login: jest.fn().mockResolvedValue({ isErr: () => false, value: tokens }) } as unknown as AuthService;
    const controller = new AuthController(auth);

    expect((auth.login as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.login({ email: 'a@a.com', password: 'p' });
    expect(auth.login).toHaveBeenCalledWith('a@a.com', 'p');
    expect(result).toEqual(tokens);
  });

  it('me: estado inicial y retorna usuario', async () => {
    const auth = { me: jest.fn().mockResolvedValue({ isErr: () => false, value: tokens.user }) } as unknown as AuthService;
    const controller = new AuthController(auth);
    const req = { user: { id: 'u1', email: 'a@a.com', role: 'CUSTOMER' as const, customerId: 'c1' } };

    expect((auth.me as jest.Mock)).not.toHaveBeenCalled();
    const result = await controller.me(req as never);
    expect(auth.me).toHaveBeenCalledWith('u1');
    expect(result).toEqual(tokens.user);
  });
});
