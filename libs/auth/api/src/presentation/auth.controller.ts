import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { toHttpException } from '@org/shared-api';
import { AuthService } from '../application/auth.service';
import { RequestUser } from '../infrastructure/jwt.strategy';
import { LoginDto, RegisterDto } from './dto/auth.dto';

type AuthenticatedRequest = Request & { user: RequestUser };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  async register(@Body() body: RegisterDto) {
    const result = await this.auth.register(body);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @Post('login')
  async login(@Body() body: LoginDto) {
    const result = await this.auth.login(body.email, body.password);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('me')
  async me(@Req() req: AuthenticatedRequest) {
    const result = await this.auth.me(req.user.id);
    if (result.isErr()) return toHttpException(result.error);
    return result.value;
  }
}
