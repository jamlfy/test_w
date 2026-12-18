import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { DynamoDbService, PrismaService } from '@org/shared-api';
import { AuthService } from './application/auth.service';
import { AUTH_REPOSITORY } from './domain/user';
import { DynamoAuthRepository } from './infrastructure/dynamo-auth.repository';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { PrismaAuthRepository } from './infrastructure/prisma-auth.repository';
import { AuthController } from './presentation/auth.controller';

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-secret-change-me',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
    }),
  ],
  controllers: [AuthController],
  providers: [
    PrismaService,
    DynamoDbService,
    AuthService,
    JwtStrategy,
    {
      provide: AUTH_REPOSITORY,
      useFactory: (prisma: PrismaService, dynamo: DynamoDbService) =>
        process.env.DB_PROVIDER !== 'postgres'
          ? new DynamoAuthRepository(dynamo)
          : new PrismaAuthRepository(prisma),
      inject: [PrismaService, DynamoDbService],
    },
  ],
  exports: [AuthService, JwtModule, AUTH_REPOSITORY],
})
export class AuthModule {}
