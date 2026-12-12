import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const url = req.url ?? '';
    if (url.startsWith('/docs') || url.startsWith('/api')) {
      return next.handle();
    }

    return next.handle().pipe(
      map((body) => {
        if (body && typeof body === 'object' && 'data' in body) {
          return body;
        }
        return { data: body ?? null };
      }),
    );
  }
}
