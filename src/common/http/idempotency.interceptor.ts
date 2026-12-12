import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, of, tap } from 'rxjs';
import { MemoryStore } from '../../store/memory.store';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly store: MemoryStore) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    if (req.method !== 'POST') {
      return next.handle();
    }

    const key = req.headers['idempotency-key'];
    if (!key || typeof key !== 'string') {
      return next.handle();
    }

    const cached = this.store.idempotency.get(key);
    if (cached) {
      return of(cached);
    }

    return next.handle().pipe(
      tap((body) => {
        this.store.idempotency.set(key, body);
      }),
    );
  }
}
