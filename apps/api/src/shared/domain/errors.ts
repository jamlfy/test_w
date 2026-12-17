export type DomainErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'OUT_OF_STOCK'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'PAYMENT_FAILED'
  | 'PROVIDER_ERROR'
  | 'INVALID_STATE';

export class DomainError {
  constructor(
    public readonly code: DomainErrorCode,
    public readonly message: string,
    public readonly details?: unknown,
  ) {}
}

export const notFound = (message: string, details?: unknown) =>
  new DomainError('NOT_FOUND', message, details);
export const validation = (message: string, details?: unknown) =>
  new DomainError('VALIDATION', message, details);
export const conflict = (message: string, details?: unknown) =>
  new DomainError('CONFLICT', message, details);
export const outOfStock = (message = 'Insufficient stock') =>
  new DomainError('OUT_OF_STOCK', message);
export const unauthorized = (message = 'Unauthorized') =>
  new DomainError('UNAUTHORIZED', message);
export const forbidden = (message = 'Forbidden') =>
  new DomainError('FORBIDDEN', message);
export const paymentFailed = (message: string, details?: unknown) =>
  new DomainError('PAYMENT_FAILED', message, details);
export const providerError = (message: string, details?: unknown) =>
  new DomainError('PROVIDER_ERROR', message, details);
export const invalidState = (message: string, details?: unknown) =>
  new DomainError('INVALID_STATE', message, details);
