import { toHttpException } from './http-error';
import { DomainError } from '../domain/errors';

function getStatus(code: DomainError['code']): number {
  try {
    toHttpException(new DomainError(code, 'msg'));
  } catch (e) {
    return (e as { status: number }).status;
  }
  return 0;
}

describe('toHttpException', () => {
  it('case NOT_FOUND', () => {
    expect(() => toHttpException(new DomainError('NOT_FOUND', 'nf'))).toThrow();
    expect(getStatus('NOT_FOUND')).toBe(404);
  });
  it('case VALIDATION', () => {
    expect(() =>
      toHttpException(new DomainError('VALIDATION', 'bad')),
    ).toThrow();
    expect(getStatus('VALIDATION')).toBe(400);
  });
  it('case CONFLICT', () => {
    expect(() => toHttpException(new DomainError('CONFLICT', 'c'))).toThrow();
    expect(getStatus('CONFLICT')).toBe(409);
  });
  it('case OUT_OF_STOCK', () => {
    expect(() =>
      toHttpException(new DomainError('OUT_OF_STOCK', 'oos')),
    ).toThrow();
    expect(getStatus('OUT_OF_STOCK')).toBe(409);
  });
  it('case INVALID_STATE', () => {
    expect(() =>
      toHttpException(new DomainError('INVALID_STATE', 'inv')),
    ).toThrow();
    expect(getStatus('INVALID_STATE')).toBe(409);
  });
  it('case UNAUTHORIZED', () => {
    expect(() =>
      toHttpException(new DomainError('UNAUTHORIZED', 'u')),
    ).toThrow();
    expect(getStatus('UNAUTHORIZED')).toBe(401);
  });
  it('case FORBIDDEN', () => {
    expect(() => toHttpException(new DomainError('FORBIDDEN', 'f'))).toThrow();
    expect(getStatus('FORBIDDEN')).toBe(403);
  });
  it('case PAYMENT_FAILED', () => {
    expect(() =>
      toHttpException(new DomainError('PAYMENT_FAILED', 'p')),
    ).toThrow();
    expect(getStatus('PAYMENT_FAILED')).toBe(422);
  });
  it('case PROVIDER_ERROR', () => {
    expect(() =>
      toHttpException(new DomainError('PROVIDER_ERROR', 'pe')),
    ).toThrow();
    expect(getStatus('PROVIDER_ERROR')).toBe(500);
  });
  it('default case', () => {
    expect(() =>
      toHttpException(new DomainError('UNKNOWN' as DomainError['code'], 'x')),
    ).toThrow();
    let status = 0;
    try {
      toHttpException(new DomainError('UNKNOWN' as DomainError['code'], 'x'));
    } catch (e) {
      status = (e as { status: number }).status;
    }
    expect(status).toBe(500);
  });
});
