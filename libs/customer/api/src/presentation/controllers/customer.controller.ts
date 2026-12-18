import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { toHttpException } from '@org/shared-api';
import { GetCustomerUseCase } from '../../application/use-cases/get-customer.use-case';

interface RequestUser {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  customerId: string | null;
}
type AuthenticatedRequest = Request & { user: RequestUser };

@Controller('customers')
@UseGuards(AuthGuard('jwt'))
export class CustomerController {
  constructor(private readonly getCustomer: GetCustomerUseCase) {}

  @Get('me')
  async me(@Req() req: AuthenticatedRequest) {
    if (!req.user.customerId) return { message: 'No customer profile' };
    const result = await this.getCustomer.execute(
      req.user.customerId,
      req.user,
    );
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @Get(':id')
  async get(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const result = await this.getCustomer.execute(id, req.user);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }
}
