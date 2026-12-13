import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { from, Observable, of } from 'rxjs';
import { switchMap, tap } from 'rxjs/operators';
import { AppStoreService } from '../../store/app-store.service';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly store: AppStoreService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    if (req.method !== 'POST') {
      return next.handle();
    }

    const key = req.headers['idempotency-key'];
    if (!key || typeof key !== 'string') {
      return next.handle();
    }

    return from(this.store.getIdempotency(key)).pipe(
      switchMap((cached) => {
        if (cached) {
          return of(cached);
        }
        return next.handle().pipe(
          tap((body) => {
            void this.store.setIdempotency(key, body);
          }),
        );
      }),
    );
  }
}