export const Injectable = (): ClassDecorator => () => undefined;
export const Inject =
  (_token?: unknown): ParameterDecorator =>
  () =>
    undefined;
export const Module =
  (_opts?: unknown): ClassDecorator =>
  () =>
    undefined;
export const Global = (): ClassDecorator => () => undefined;
export const Controller =
  (_prefix?: unknown): ClassDecorator =>
  () =>
    undefined;
export const Get =
  (_path?: unknown): MethodDecorator =>
  () =>
    undefined;
export const Post =
  (_path?: unknown): MethodDecorator =>
  () =>
    undefined;
export const Body = (): ParameterDecorator => () => undefined;
export const Param =
  (_name?: unknown): ParameterDecorator =>
  () =>
    undefined;
export const Query =
  (_name?: unknown): ParameterDecorator =>
  () =>
    undefined;
export const Req = (): ParameterDecorator => () => undefined;
export const UseGuards =
  (..._guards: unknown[]): MethodDecorator & ClassDecorator =>
  () =>
    undefined;
export const AuthGuard = (_name?: string): unknown => class {};

class HttpException extends Error {
  status: number;
  response: unknown;
  constructor(response: unknown, status: number) {
    super(
      typeof response === 'string'
        ? response
        : ((response as { message?: string })?.message ?? 'Error'),
    );
    this.response = response;
    this.status = status;
  }
  getStatus() {
    return this.status;
  }
}

export class BadRequestException extends HttpException {
  constructor(r: unknown) {
    super(r, 400);
  }
}
export class UnauthorizedException extends HttpException {
  constructor(r: unknown) {
    super(r, 401);
  }
}
export class ForbiddenException extends HttpException {
  constructor(r: unknown) {
    super(r, 403);
  }
}
export class NotFoundException extends HttpException {
  constructor(r: unknown) {
    super(r, 404);
  }
}
export class ConflictException extends HttpException {
  constructor(r: unknown) {
    super(r, 409);
  }
}
export class UnprocessableEntityException extends HttpException {
  constructor(r: unknown) {
    super(r, 422);
  }
}
export class InternalServerErrorException extends HttpException {
  constructor(r: unknown) {
    super(r, 500);
  }
}
