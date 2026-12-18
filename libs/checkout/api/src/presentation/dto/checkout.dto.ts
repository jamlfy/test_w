import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

class DeliveryDto {
  @IsString()
  addressLine!: string;

  @IsString()
  city!: string;
}

class CustomerDto {
  @IsString()
  name!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  email?: string;
}

export class CreateTransactionDto {
  @IsString()
  productId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @IsString()
  idempotencyKey!: string;

  @ValidateNested()
  @Type(() => DeliveryDto)
  delivery!: DeliveryDto;

  @ValidateNested()
  @Type(() => CustomerDto)
  customer!: CustomerDto;
}

export class PayTransactionDto {
  @IsString()
  cardToken!: string;

  @IsString()
  acceptanceToken!: string;

  @IsOptional()
  @IsString()
  paymentBrand?: string;

  @IsOptional()
  @IsString()
  paymentLast4?: string;
}
