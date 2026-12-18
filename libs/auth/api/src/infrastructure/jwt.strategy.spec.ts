jest.mock(
  '@nestjs/passport',
  () => ({
    PassportStrategy: (_Strategy: unknown) => {
      return class MockPassportStrategy {
        constructor(_opts?: unknown) {}
      };
    },
  }),
  { virtual: true },
);
jest.mock(
  'passport-jwt',
  () => ({
    ExtractJwt: { fromAuthHeaderAsBearerToken: () => 'bearer' },
    Strategy: class MockStrategy {},
  }),
  { virtual: true },
);

import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  it('initial state and validates payload', async () => {
    const strategy = new JwtStrategy();
    const result = await strategy.validate({
      sub: 'u1',
      email: 'a@a.com',
      role: 'CUSTOMER',
      customerId: 'c1',
    });
    expect(result).toEqual({
      id: 'u1',
      email: 'a@a.com',
      role: 'CUSTOMER',
      customerId: 'c1',
    });
  });

  it('execution: maps missing customerId to null', async () => {
    const strategy = new JwtStrategy();
    const result = await strategy.validate({
      sub: 'u1',
      email: 'a@a.com',
      role: 'CUSTOMER',
      customerId: undefined as never,
    });
    expect(result.customerId).toBeNull();
  });
});
