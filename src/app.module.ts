import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './common/auth/jwt-auth.guard';
import { RolesGuard } from './common/auth/roles.guard';
import { ApiExceptionFilter } from './common/http/api-exception.filter';
import { EnvelopeInterceptor } from './common/http/envelope.interceptor';
import { IdempotencyInterceptor } from './common/http/idempotency.interceptor';
import { buildTypeOrmOptions } from './database/typeorm.config';
import { DriversModule } from './drivers/drivers.module';
import { PlacesModule } from './places/places.module';
import { QuotesModule } from './quotes/quotes.module';
import { StoreModule } from './store/store.module';
import { TripsModule } from './trips/trips.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(buildTypeOrmOptions()),
    StoreModule,
    AuthModule,
    UsersModule,
    PlacesModule,
    QuotesModule,
    DriversModule,
    TripsModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: EnvelopeInterceptor },
    { provide: APP_INTERCEPTOR, useClass: IdempotencyInterceptor },
  ],
})
export class AppModule {}