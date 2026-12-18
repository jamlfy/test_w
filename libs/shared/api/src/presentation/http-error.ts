import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DomainError } from '../domain/errors';

export function toHttpException(err: DomainError): never {
  const payload = {
    code: err.code,
    message: err.message,
    details: err.details,
  };
  switch (err.code) {
    case 'NOT_FOUND':
      throw new NotFoundException(payload);
    case 'VALIDATION':
      throw new BadRequestException(payload);
    case 'CONFLICT':
    case 'OUT_OF_STOCK':
    case 'INVALID_STATE':
      throw new ConflictException(payload);
    case 'UNAUTHORIZED':
      throw new UnauthorizedException(payload);
    case 'FORBIDDEN':
      throw new ForbiddenException(payload);
    case 'PAYMENT_FAILED':
      throw new UnprocessableEntityException(payload);
    case 'PROVIDER_ERROR':
      throw new InternalServerErrorException(payload);
    default:
      throw new InternalServerErrorException(payload);
  }
}
