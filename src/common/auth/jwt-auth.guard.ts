import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ApiException } from '../http/api-exception';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const url = context.switchToHttp().getRequest().url ?? '';
    if (isPublic || url.startsWith('/docs')) {
      return true;
    }

    const req = context.switchToHttp().getRequest();
    const header = req.headers.authorization as string | undefined;
    const [type, token] = header?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHENTICATED',
        'Se requiere Authorization Bearer',
      );
    }

    try {
      const payload = this.jwtService.verify(token);
      if (payload.type && payload.type !== 'access') {
        throw new Error('invalid token type');
      }
      req.user = {
        id: payload.sub,
        role: payload.role,
        name: payload.name,
      };
      return true;
    } catch {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'UNAUTHENTICATED',
        'Sesión inválida o expirada',
      );
    }
  }
}
