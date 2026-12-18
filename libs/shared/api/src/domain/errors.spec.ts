import {
  conflict,
  DomainError,
  forbidden,
  notFound,
  outOfStock,
  unauthorized,
  validation,
} from './errors';

describe('DomainError helpers', () => {
  it('base: creates a not found error', () => {
    expect(notFound('x')).toEqual(new DomainError('NOT_FOUND', 'x', undefined));
  });

  it('execution: creates different domain errors by helper', () => {
    expect(validation('v').code).toBe('VALIDATION');
    expect(conflict('c').code).toBe('CONFLICT');
    expect(outOfStock().code).toBe('OUT_OF_STOCK');
    expect(unauthorized().code).toBe('UNAUTHORIZED');
    expect(forbidden().code).toBe('FORBIDDEN');
  });

  it('returns consistent shape for same input', () => {
    expect(notFound('x')).toEqual(new DomainError('NOT_FOUND', 'x', undefined));
  });
});
